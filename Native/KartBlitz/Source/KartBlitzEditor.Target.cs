using UnrealBuildTool;

public class KartBlitzEditorTarget : TargetRules
{
    public KartBlitzEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        ExtraModuleNames.Add("KartBlitz");
    }
}
