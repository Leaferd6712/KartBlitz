using UnrealBuildTool;

public class KartBlitz : ModuleRules
{
    public KartBlitz(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] {
            "Core", "CoreUObject", "Engine", "InputCore", "EnhancedInput", "KBDrive"
        });
    }
}
