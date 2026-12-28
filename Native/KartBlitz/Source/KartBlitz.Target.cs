using UnrealBuildTool;

public class KartBlitzTarget : TargetRules
{
    public KartBlitzTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        ExtraModuleNames.Add("KartBlitz");
    }
}
