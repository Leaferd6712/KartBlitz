#include "KBRace.h"
#include "Camera/CameraComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/LocalPlayer.h"
#include "Engine/StaticMesh.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"
#include "EnhancedPlayerInput.h"
#include "GameFramework/PlayerController.h"
#include "InputAction.h"
#include "InputMappingContext.h"
#include "Kismet/GameplayStatics.h"
#include "Kismet/KismetSystemLibrary.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

namespace
{
const TCHAR* Slot = TEXT("KB_Sunset_Prototype_1");
enum EDriveAction { Gas, Brake, Left, Right, Stick, Start, Restart, Exit };
}

AKBFormula::AKBFormula()
{
    PrimaryActorTick.bCanEverTick = true;
    SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("Chassis")));
    Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Chase"));
    Camera->SetupAttachment(RootComponent);
    Camera->SetRelativeLocationAndRotation(FVector(-760,0,355), FRotator(-9.05,0,0));
    Camera->FieldOfView = 94.f;

    static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Wheel(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
    auto Part = [&](FName Label, FVector Position, FVector Scale, UStaticMesh* Mesh)
    {
        auto* Piece = CreateDefaultSubobject<UStaticMeshComponent>(Label);
        Piece->SetupAttachment(RootComponent);
        Piece->SetStaticMesh(Mesh);
        Piece->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Piece->SetRelativeLocation(Position);
        Piece->SetRelativeScale3D(Scale);
        return Piece;
    };
    Part(TEXT("Floor"),FVector(0,0,20),FVector(3.8,1.65,.18),Cube.Object);
    Part(TEXT("Nose"),FVector(110,0,42),FVector(2.4,.45,.38),Cube.Object);
    Part(TEXT("Cockpit"),FVector(-30,0,62),FVector(1.45,.72,.71),Cube.Object);
    Part(TEXT("FrontWing"),FVector(207,0,18),FVector(.36,2.12,.14),Cube.Object);
    Part(TEXT("WingMount"),FVector(-185,0,66),FVector(.2,.24,1.),Cube.Object);
    Part(TEXT("RearWing"),FVector(-185,0,117),FVector(.47,2.1,.24),Cube.Object);
    for (int32 I=0; I<4; ++I)
    {
        const FVector Center(I<2 ? 150 : -140, I%2 ? 100 : -100, 39);
        auto* Hub = Part(FName(*FString::Printf(TEXT("Tyre%d"),I)), Center, FVector(.76,.76,.48), Wheel.Object);
        Hub->SetRelativeRotation(FRotator(0,0,90));
        if (I<2) FrontHubs.Add(Hub);
    }
}

void AKBFormula::BeginPlay()
{
    Super::BeginPlay();
    TInlineComponentArray<UStaticMeshComponent*> Pieces(this);
    for (auto* Piece : Pieces)
    {
        const bool bBlack = Piece->GetName().StartsWith(TEXT("Tyre")) || Piece->GetName().Contains(TEXT("Wing"));
        if (auto* Paint = Piece->CreateDynamicMaterialInstance(0))
            Paint->SetVectorParameterValue(TEXT("Color"), bBlack ? FLinearColor(.012f,.015f,.02f) : FLinearColor(.01f,.8f,.53f));
    }
    if (const auto* Record = Cast<UKBRecord>(UGameplayStatics::LoadGameFromSlot(Slot,0)))
        Drive.BestTicks = FMath::Max(0, Record->BestTicks);
    ApplyPose(1);
}

void AKBFormula::SetupPlayerInputComponent(UInputComponent* Input)
{
    Super::SetupPlayerInputComponent(Input);
    auto* PC = CastChecked<APlayerController>(GetController());
    auto* System = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(PC->GetLocalPlayer());
    auto* Enhanced = CastChecked<UEnhancedInputComponent>(Input);
    if (!ensure(System)) return;
    if (Bindings) System->RemoveMappingContext(Bindings);
    Bindings = NewObject<UInputMappingContext>(this);
    Actions.Reset();
    auto Map = [this,Enhanced](EDriveAction Id, FKey Key, FKey Alternate, bool Analog)
    {
        auto* Action = NewObject<UInputAction>(this);
        Action->ValueType = Analog ? EInputActionValueType::Axis1D : EInputActionValueType::Boolean;
        check(Actions.Num()==int32(Id));
        Actions.Add(Action);
        if (Analog) Enhanced->BindActionValue(Action);
        Bindings->MapKey(Action, Key);
        if (Alternate.IsValid()) Bindings->MapKey(Action, Alternate);
        return Action;
    };
    Map(Gas,EKeys::W,EKeys::Gamepad_RightTriggerAxis,true);
    Map(Brake,EKeys::S,EKeys::Gamepad_LeftTriggerAxis,true);
    Map(Left,EKeys::A,FKey(),true);
    Map(Right,EKeys::D,FKey(),true);
    Map(Stick,EKeys::Gamepad_LeftX,FKey(),true);
    Enhanced->BindAction(Map(Start,EKeys::Enter,EKeys::Gamepad_FaceButton_Bottom,false), ETriggerEvent::Started,this,&AKBFormula::StartRun);
    Enhanced->BindAction(Map(Restart,EKeys::R,EKeys::Gamepad_FaceButton_Left,false), ETriggerEvent::Started,this,&AKBFormula::ResetRun);
    Enhanced->BindAction(Map(Exit,EKeys::Escape,EKeys::Gamepad_FaceButton_Right,false), ETriggerEvent::Started,this,&AKBFormula::Back);
    System->AddMappingContext(Bindings, 0);
}

void AKBFormula::EndPlay(const EEndPlayReason::Type Reason)
{
    if (auto* PC = Cast<APlayerController>(GetController()))
        if (auto* System = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(PC->GetLocalPlayer()))
            if (Bindings) System->RemoveMappingContext(Bindings);
    Super::EndPlay(Reason);
}

void AKBFormula::StartRun()
{
    if (!bDriving) { bDriving=true; ResetRun(); }
}

void AKBFormula::ResetRun()
{
    const int32 Best = Drive.BestTicks;
    Drive = KB::Motion();
    Drive.BestTicks = Best;
    ApplyPose(1);
}

void AKBFormula::Back()
{
    if (bDriving) { bDriving=false; ResetRun(); }
    else UKismetSystemLibrary::QuitGame(this, Cast<APlayerController>(GetController()), EQuitPreference::Quit, false);
}

void AKBFormula::SaveRecord()
{
    auto* Record = NewObject<UKBRecord>();
    Record->BestTicks = Drive.BestTicks;
    bRecordFailed = !UGameplayStatics::SaveGameToSlot(Record, Slot, 0);
}

void AKBFormula::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    if (!bDriving || Actions.Num() <= Stick) return;
    auto* PC = Cast<APlayerController>(GetController());
    auto* Input = PC ? Cast<UEnhancedPlayerInput>(PC->PlayerInput) : nullptr;
    if (!Input) return;
    auto Axis = [&](EDriveAction Id){return Input->GetActionValue(Actions[Id]).Get<float>();};
    const float X = Axis(Stick);
    const float Analog = FMath::Sign(X)*FMath::Max(0.f,FMath::Abs(X)-.12f)/.88f;
    const KB::Controls Controls{Axis(Gas),Axis(Brake),Axis(Right)-Axis(Left)+Analog};
    const int32 Best = Drive.BestTicks;
    const double Alpha = Drive.AdvanceFrame(Controls,DeltaSeconds);
    if (Best != Drive.BestTicks) SaveRecord();
    ApplyPose(Alpha);
}

void AKBFormula::ApplyPose(double Fraction)
{
    const KB::Pose P = Drive.Interpolate(Fraction);
    SetActorLocationAndRotation(FVector(P.X,P.Y,P.Height)*100. + FVector(0,0,6),
        FRotator(FMath::RadiansToDegrees(P.Pitch),FMath::RadiansToDegrees(P.Yaw),FMath::RadiansToDegrees(P.Roll)));
    for (auto* Hub : FrontHubs) Hub->SetRelativeRotation(FRotator(0,Drive.Steer*16.,90));
}
