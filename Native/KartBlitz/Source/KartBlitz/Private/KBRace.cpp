#include "KBRace.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/PlayerStart.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

AKBRaceMode::AKBRaceMode()
{
    DefaultPawnClass = AKBFormula::StaticClass();
    HUDClass = AKBRaceHUD::StaticClass();
    bStartPlayersAsSpectators = false;
}

AActor* AKBRaceMode::ChoosePlayerStart_Implementation(AController* Player)
{
    if (auto* Placed = Super::ChoosePlayerStart_Implementation(Player)) return Placed;
    // Engine Entry has no authored starting grid.
    const auto Start = KB::Motion::Point(0);
    return GetWorld()->SpawnActor<APlayerStart>(FVector(Start.X,Start.Y,Start.Height+1.)*100., FRotator::ZeroRotator);
}

void AKBRaceMode::BeginPlay()
{
    Super::BeginPlay();
    GetWorld()->SpawnActor<AKBTrack>();
}

AKBTrack::AKBTrack()
{
    SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("Circuit")));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Shape(TEXT("/Engine/BasicShapes/Cube.Cube"));
    Cube = Shape.Object;
    auto* Sun = CreateDefaultSubobject<UDirectionalLightComponent>(TEXT("Sun"));
    Sun->SetupAttachment(RootComponent);
    Sun->SetRelativeRotation(FRotator(-38, 58, 0));
    Sun->SetIntensity(5.f);
    Sun->bAtmosphereSunLight = true;
    auto* Sky = CreateDefaultSubobject<USkyAtmosphereComponent>(TEXT("Sky"));
    Sky->SetupAttachment(RootComponent);
    auto* Fill = CreateDefaultSubobject<USkyLightComponent>(TEXT("Fill"));
    Fill->SetupAttachment(RootComponent);
    Fill->SetMobility(EComponentMobility::Movable);
    Fill->SetIntensity(1.f);
}

void AKBTrack::BeginPlay()
{
    Super::BeginPlay();
    if (!ensure(Cube)) return;
    auto Batch = [this](FLinearColor Color)
    {
        auto* Mesh = NewObject<UInstancedStaticMeshComponent>(this);
        Mesh->SetupAttachment(RootComponent);
        Mesh->SetStaticMesh(Cube);
        Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Mesh->SetCanEverAffectNavigation(false);
        Mesh->RegisterComponent();
        if (auto* Paint = Mesh->CreateDynamicMaterialInstance(0))
            Paint->SetVectorParameterValue(TEXT("Color"), Color);
        return Mesh;
    };
    auto* Road = Batch(FLinearColor(.07f,.075f,.095f));
    auto* Grass = Batch(FLinearColor(.14f,.3f,.14f));
    auto* White = Batch(FLinearColor(.94f,.95f,.89f));
    auto* Red = Batch(FLinearColor(.85f,.045f,.06f));
    auto* Dark = Batch(FLinearColor(.025f,.024f,.04f));
    Grass->AddInstance(FTransform(FQuat::Identity,FVector(0,0,-1300),FVector(1600,1600,2)));

    for (int32 I = 0; I < KB::Motion::Count(); ++I)
    {
        const auto P = KB::Motion::Surface(I,.5,0);
        const FRotator Frame(FMath::RadiansToDegrees(P.Pitch),FMath::RadiansToDegrees(P.Yaw),
                             FMath::RadiansToDegrees(P.Roll));
        const FVector Center = FVector(P.X, P.Y, P.Height) * 100.;
        auto Block = [&](UInstancedStaticMeshComponent* Mesh, double Y, double Z, double Length, double Width, double Height)
        {
            const FVector Location = Center + Frame.RotateVector(FVector(0,Y,Z) * 100.);
            Mesh->AddInstance(FTransform(Frame, Location, FVector(Length, Width, Height)));
        };
        Block(Road, 0,-.16, 2.9,16,.32);
        for (int32 Side : {-1,1})
        {
            Block(Grass, Side*9.7,-.18,3.3,3.4,.32);
            Block(White, Side*7.75,.012,3,.14,.025);
            Block((I/3)%2 ? Red : White,Side*8.27,.02,3,.52,.07);
            Block((I/6)%2 ? White : Dark,Side*11.4,.48,3.45,.45,1.1);
            if (I%12 == 0) Block(Red,Side*11.4,1.45,.22,.22,1.25);
        }
        if (I == 0)
        {
            for (int32 Tile = 0; Tile < 16; ++Tile)
                Block(Tile%2 ? White : Dark, Tile-7.5,.03,1.,1.,.04);
            for (int32 Side : {-1,1}) Block(Dark,Side*10.8,4,.65,.65,8);
            Block(Red,0,8,1,22,1.3);
        }
    }
}
