#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "GameFramework/Pawn.h"
#include "GameFramework/SaveGame.h"
#include "KBMotion.h"
#include "KBRace.generated.h"

class UCameraComponent;
class UInputMappingContext;
class UInputAction;
class UStaticMeshComponent;

UCLASS()
class UKBRecord : public USaveGame
{
    GENERATED_BODY()
public:
    UPROPERTY(SaveGame)
    int32 BestTicks = 0;
};

UCLASS()
class AKBRaceMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AKBRaceMode();
    virtual AActor* ChoosePlayerStart_Implementation(AController* Player) override;
    virtual void BeginPlay() override;
};

UCLASS()
class AKBTrack : public AActor
{
    GENERATED_BODY()
public:
    AKBTrack();
    virtual void BeginPlay() override;
private:
    UPROPERTY()
    TObjectPtr<UStaticMesh> Cube;
};

UCLASS()
class AKBFormula : public APawn
{
    GENERATED_BODY()
public:
    AKBFormula();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;
    virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
    virtual void EndPlay(const EEndPlayReason::Type Reason) override;
    const KB::Motion& GetDrive() const { return Drive; }
    bool IsDriving() const { return bDriving; }
    bool RecordFailed() const { return bRecordFailed; }
private:
    UPROPERTY()
    TObjectPtr<UCameraComponent> Camera;
    UPROPERTY()
    TArray<TObjectPtr<UStaticMeshComponent>> FrontHubs;
    UPROPERTY()
    TObjectPtr<UInputMappingContext> Bindings;
    UPROPERTY()
    TArray<TObjectPtr<UInputAction>> Actions;
    KB::Motion Drive;
    bool bDriving = false;
    bool bRecordFailed = false;
    void StartRun();
    void Back();
    void ResetRun();
    void ApplyPose(double Fraction);
    void SaveRecord();
};

UCLASS()
class AKBRaceHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
};
