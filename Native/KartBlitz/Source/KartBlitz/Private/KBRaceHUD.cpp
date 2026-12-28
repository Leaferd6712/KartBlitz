#include "KBRace.h"
#include "Engine/Canvas.h"
#include "GameFramework/PlayerController.h"

void AKBRaceHUD::DrawHUD()
{
    Super::DrawHUD();
    const auto* Car = PlayerOwner ? Cast<AKBFormula>(PlayerOwner->GetPawn()) : nullptr;
    if (!Car || !Canvas) return;
    const KB::Motion& State = Car->GetDrive();
    const float S = FMath::Min(Canvas->SizeX/1280.f, Canvas->SizeY/720.f);
    const FLinearColor Ink(.043f,.017f,.115f,.96f), Gold(1,.68f,.06f), Mint(.16f,1,.75f);
    const FString Best = State.BestTicks ? FString::Printf(TEXT("BEST   %.3f s"), State.BestTicks*KB::StepSeconds)
                                        : TEXT("BEST   --");
    auto Label = [&](const FString& Value, float X, float Y, float Size, FLinearColor Color)
    {
        DrawText(Value, Color, X*S, Y*S, nullptr, Size*S, false);
    };
    if (!Car->IsDriving())
    {
        DrawRect(Ink, 40*S, 62*S, 395*S, 268*S);
        DrawRect(Mint, 40*S, 62*S, 395*S, 5*S);
        Label(TEXT("THE PADDOCK"), 68, 90, 1.6f, Mint);
        Label(TEXT("KART"), 64, 120, 4.5f, FLinearColor::White);
        Label(TEXT("BLITZ"), 64, 180, 4.5f, Gold);
        Label(Best, 68, 270, 1.7f, FLinearColor::White);
        const float Right = Canvas->SizeX/S - 438;
        DrawRect(Ink, Right*S, 62*S, 398*S, 268*S);
        Label(TEXT("SUNSET SPEEDWAY"), Right+24, 86, 2, Mint);
        Label(TEXT("1.44 KM    /    SOLO PRACTICE"), Right+24, 132, 1.35f, FLinearColor::White);
        DrawRect(Gold, (Right+24)*S, 182*S, 350*S, 54*S);
        Label(TEXT("ENTER / A    DRIVE"), Right+40, 194, 1.9f, Ink);
        Label(TEXT("ESC / B    QUIT"), Right+30, 266, 1.6f, FLinearColor::White);
        Label(TEXT("WASD or left stick and triggers"), 48, 655, 1.6f, FLinearColor::White);
        return;
    }
    DrawRect(Ink,24*S,24*S,350*S,110*S);
    Label(FString::Printf(TEXT("LAP %d    %.3f s"), State.Laps+1, State.Ticks*KB::StepSeconds),40,36,2,Gold);
    Label(Best,40,71,1.4f,Mint);
    if (State.Invalid) Label(TEXT("OFF TRACK   /   LAP INVALID"),40,102,1.25f,FLinearColor::White);
    if (Car->RecordFailed()) Label(TEXT("Could not save best lap"),40,150,1.5f,Gold);
    const float Bottom = Canvas->SizeY/S;
    DrawRect(Ink,24*S,(Bottom-116)*S,415*S,92*S);
    Label(FString::Printf(TEXT("%.0f KM/H"),State.Speed*3.6),42,Bottom-110,2.8f,Mint);
    Label(TEXT("R / X   Restart      ESC / B   Paddock"),42,Bottom-60,1.3f,FLinearColor::White);
}
