using UnrealBuildTool;

public class KartBlitzServerTarget : TargetRules
{
    public KartBlitzServerTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Server;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        ExtraModuleNames.Add("KartBlitz");
    }
}
