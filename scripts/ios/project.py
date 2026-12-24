"""Writes ios/PiedmontPlanner.xcodeproj. Run it only to add a target or a build setting: files in App, Shared, Widget, Tests and UITests are picked up by themselves.
python3 scripts/ios/project.py"""
import hashlib, os
ID = lambda s: hashlib.md5(s.encode()).hexdigest()[:24].upper()
O = {}
def obj(key, isa, body): O[ID(key)] = (isa, key, body); return ID(key)
q = lambda s: '"' + str(s).replace('"', '\\"') + '"'
def ref(k): return f'{ID(k)} /* {k.split(":")[-1]} */'
def lst(ks): return '(\n' + ''.join(f'\t\t\t\t{ref(k)},\n' for k in ks) + '\t\t\t)'
def cfg(name, kind, base, settings): obj(f'{name}:{kind}', 'XCBuildConfiguration', (f'baseConfigurationReference = {ref("file:" + base)};\n\t\t\t' if base else '') + 'buildSettings = {\n' + ''.join(f'\t\t\t\t{k} = {q(v)};\n' for k, v in sorted(settings.items())) + f'\t\t\t}};\n\t\t\tname = {kind};')
def cfgs(name, settings, extra={}, base=False):
    for kind in ('Debug', 'Release'): cfg(name, kind, f'{kind}.xcconfig' if base else None, {**settings, **extra.get(kind, {})})
    obj(f'configs:{name}', 'XCConfigurationList', f'buildConfigurations = {lst([f"{name}:Debug", f"{name}:Release"])};\n\t\t\tdefaultConfigurationIsVisible = 0;\n\t\t\tdefaultConfigurationName = Release;')
for d in ('App', 'Shared', 'Widget', 'Tests', 'UITests'): obj(f'folder:{d}', 'PBXFileSystemSynchronizedRootGroup', f'path = {d};\n\t\t\tsourceTree = "<group>";')
for f, t in (('Shared.xcconfig', 'text.xcconfig'), ('Debug.xcconfig', 'text.xcconfig'), ('Release.xcconfig', 'text.xcconfig'), ('App-Info.plist', 'text.plist.xml'), ('Widget-Info.plist', 'text.plist.xml'), ('Planner.entitlements', 'text.plist.entitlements')):
    obj(f'file:{f}', 'PBXFileReference', f'lastKnownFileType = {t};\n\t\t\tpath = {q(f)};\n\t\t\tsourceTree = "<group>";')
obj('file:phone', 'PBXFileReference', 'lastKnownFileType = folder;\n\t\t\tname = phone;\n\t\t\tpath = ../phone;\n\t\t\tsourceTree = "<group>";')
P = [('App', 'PiedmontPlanner', 'app', 'wrapper.application'), ('Widget', 'PlannerWidget', 'appex', '"wrapper.app-extension"'), ('Tests', 'PiedmontPlannerTests', 'xctest', 'wrapper.cfbundle'), ('UITests', 'PiedmontPlannerUITests', 'xctest', 'wrapper.cfbundle')]
for k, n, e, t in P: obj(f'product:{n}.{e}', 'PBXFileReference', f'explicitFileType = {t};\n\t\t\tincludeInIndex = 0;\n\t\t\tpath = {n}.{e};\n\t\t\tsourceTree = BUILT_PRODUCTS_DIR;')
prod = {k: f'product:{n}.{e}' for k, n, e, t in P}
obj('group:Config', 'PBXGroup', f'children = {lst(["file:" + f for f in ("Shared.xcconfig", "Debug.xcconfig", "Release.xcconfig", "App-Info.plist", "Widget-Info.plist", "Planner.entitlements")])};\n\t\t\tpath = Config;\n\t\t\tsourceTree = "<group>";')
obj('group:Products', 'PBXGroup', f'children = {lst(prod.values())};\n\t\t\tname = Products;\n\t\t\tsourceTree = "<group>";')
obj('group:Main', 'PBXGroup', f'children = {lst(["file:phone", "folder:App", "folder:Shared", "folder:Widget", "folder:Tests", "folder:UITests", "group:Config", "group:Products"])};\n\t\t\tsourceTree = "<group>";')
def phase(k, kind, files=(), more=''): obj(f'{kind}:{k}', {'sources': 'PBXSourcesBuildPhase', 'frameworks': 'PBXFrameworksBuildPhase', 'resources': 'PBXResourcesBuildPhase', 'embed': 'PBXCopyFilesBuildPhase'}[kind], f'buildActionMask = 2147483647;\n\t\t\t{more}files = {lst(files)};\n\t\t\trunOnlyForDeploymentPostprocessing = 0;'); return f'{kind}:{k}'
for k in ('App', 'Widget'): obj(f'build:{k}:phone in Resources', 'PBXBuildFile', f'fileRef = {ref("file:phone")};')
obj('build:Widget in Embed', 'PBXBuildFile', f'fileRef = {ref(prod["Widget"])};\n\t\t\tsettings = {{ATTRIBUTES = (RemoveHeadersOnCopy, ); }};')
def dep(a, b): obj(f'proxy:{a}:{b}', 'PBXContainerItemProxy', f'containerPortal = {ref("project:PiedmontPlanner")};\n\t\t\tproxyType = 1;\n\t\t\tremoteGlobalIDString = {ID("target:" + b)};\n\t\t\tremoteInfo = {b};'); obj(f'dep:{a}:{b}', 'PBXTargetDependency', f'target = {ref("target:" + b)};\n\t\t\ttargetProxy = {ref(f"proxy:{a}:{b}")};'); return f'dep:{a}:{b}'
T = {'App': ('PiedmontPlanner', 'com.apple.product-type.application', ['App', 'Shared'], ['Widget']), 'Widget': ('PlannerWidget', 'com.apple.product-type.app-extension', ['Widget', 'Shared'], []), 'Tests': ('PiedmontPlannerTests', 'com.apple.product-type.bundle.unit-test', ['Tests'], ['App']), 'UITests': ('PiedmontPlannerUITests', 'com.apple.product-type.bundle.ui-testing', ['UITests'], ['App'])}
for k, (n, t, folders, deps) in T.items():
    phases = [phase(k, 'sources'), phase(k, 'frameworks'), phase(k, 'resources', [f'build:{k}:phone in Resources'] if k in ('App', 'Widget') else [])]
    if k == 'App': phases.append(phase(k, 'embed', ['build:Widget in Embed'], 'dstPath = "";\n\t\t\tdstSubfolderSpec = 13;\n\t\t\tname = "Embed Widget";\n\t\t\t'))
    obj(f'target:{n}', 'PBXNativeTarget', f'buildConfigurationList = {ref("configs:" + n)};\n\t\t\tbuildPhases = {lst(phases)};\n\t\t\tbuildRules = (\n\t\t\t);\n\t\t\tdependencies = {lst([dep(n, T[d][0]) for d in deps])};\n\t\t\tfileSystemSynchronizedGroups = {lst(["folder:" + f for f in folders])};\n\t\t\tname = {n};\n\t\t\tproductName = {n};\n\t\t\tproductReference = {ref(prod[k])};\n\t\t\tproductType = {q(t)};')
common = dict(CODE_SIGN_STYLE='Automatic', GENERATE_INFOPLIST_FILE='YES', PRODUCT_NAME='$(TARGET_NAME)', SWIFT_EMIT_LOC_STRINGS='NO')
cfgs('PiedmontPlanner', {**common, 'PRODUCT_BUNDLE_IDENTIFIER': '$(APP_ID)', 'INFOPLIST_FILE': 'Config/App-Info.plist', 'CODE_SIGN_ENTITLEMENTS': 'Config/Planner.entitlements', 'ASSETCATALOG_COMPILER_APPICON_NAME': 'AppIcon', 'ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME': 'AccentColor', 'LD_RUNPATH_SEARCH_PATHS': '$(inherited) @executable_path/Frameworks', 'ENABLE_PREVIEWS': 'YES'})
cfgs('PlannerWidget', {**common, 'PRODUCT_BUNDLE_IDENTIFIER': '$(APP_ID).widget', 'INFOPLIST_FILE': 'Config/Widget-Info.plist', 'CODE_SIGN_ENTITLEMENTS': 'Config/Planner.entitlements', 'SKIP_INSTALL': 'YES', 'LD_RUNPATH_SEARCH_PATHS': '$(inherited) @executable_path/Frameworks @executable_path/../../Frameworks', 'APPLICATION_EXTENSION_API_ONLY': 'YES'})
cfgs('PiedmontPlannerTests', {**common, 'PRODUCT_BUNDLE_IDENTIFIER': '$(APP_ID).tests', 'TEST_HOST': '$(BUILT_PRODUCTS_DIR)/PiedmontPlanner.app/PiedmontPlanner', 'BUNDLE_LOADER': '$(TEST_HOST)'})
cfgs('PiedmontPlannerUITests', {**common, 'PRODUCT_BUNDLE_IDENTIFIER': '$(APP_ID).uitests', 'TEST_TARGET_NAME': 'PiedmontPlanner'})
cfgs('project', dict(ALWAYS_SEARCH_USER_PATHS='NO', CLANG_ENABLE_MODULES='YES', ENABLE_STRICT_OBJC_MSGSEND='YES', ENABLE_USER_SCRIPT_SANDBOXING='YES', GCC_NO_COMMON_BLOCKS='YES', SDKROOT='iphoneos', SUPPORTED_PLATFORMS='iphoneos iphonesimulator', SUPPORTS_MACCATALYST='NO', LOCALIZATION_PREFERS_STRING_CATALOGS='YES'),
     dict(Debug=dict(DEBUG_INFORMATION_FORMAT='dwarf', ENABLE_TESTABILITY='YES', GCC_OPTIMIZATION_LEVEL='0', ONLY_ACTIVE_ARCH='YES', SWIFT_ACTIVE_COMPILATION_CONDITIONS='DEBUG', SWIFT_OPTIMIZATION_LEVEL='-Onone'), Release=dict(DEBUG_INFORMATION_FORMAT='dwarf-with-dsym', ENABLE_NS_ASSERTIONS='NO', SWIFT_COMPILATION_MODE='wholemodule', VALIDATE_PRODUCT='YES')), base=True)
attrs = ''.join(f'\t\t\t\t\t{ID("target:" + n)} = {{\n\t\t\t\t\t\tCreatedOnToolsVersion = 26.0;\n' + (f'\t\t\t\t\t\tTestTargetID = {ID("target:PiedmontPlanner")};\n' if k.endswith('Tests') else '') + '\t\t\t\t\t};\n' for k, (n, *_) in T.items())
obj('project:PiedmontPlanner', 'PBXProject', f'attributes = {{\n\t\t\t\tBuildIndependentTargetsInParallel = 1;\n\t\t\t\tLastSwiftUpdateCheck = 2600;\n\t\t\t\tLastUpgradeCheck = 2600;\n\t\t\t\tTargetAttributes = {{\n{attrs}\t\t\t\t}};\n\t\t\t}};\n\t\t\tbuildConfigurationList = {ref("configs:project")};\n\t\t\tdevelopmentRegion = en;\n\t\t\thasScannedForEncodings = 0;\n\t\t\tknownRegions = (\n\t\t\t\ten,\n\t\t\t\tBase,\n\t\t\t);\n\t\t\tmainGroup = {ID("group:Main")};\n\t\t\tminimizedProjectReferenceProxies = 1;\n\t\t\tpreferredProjectObjectVersion = 77;\n\t\t\tproductRefGroup = {ref("group:Products")};\n\t\t\tprojectDirPath = "";\n\t\t\tprojectRoot = "";\n\t\t\ttargets = {lst(["target:" + v[0] for v in T.values()])};')
out = '// !$*UTF8*$!\n{\n\tarchiveVersion = 1;\n\tclasses = {\n\t};\n\tobjectVersion = 77;\n\tobjects = {\n'
for isa in sorted({v[0] for v in O.values()}):
    out += f'\n/* Begin {isa} section */\n' + ''.join(f'\t\t{i} /* {k.split(":")[-1]} */ = {{\n\t\t\tisa = {a};\n\t\t\t{b}\n\t\t}};\n' for i, (a, k, b) in sorted(O.items()) if a == isa) + f'/* End {isa} section */\n'
out += f'\t}};\n\trootObject = {ref("project:PiedmontPlanner")};\n}}\n'
D = 'ios/PiedmontPlanner.xcodeproj'; os.makedirs(D + '/xcshareddata/xcschemes', exist_ok=True); open(D + '/project.pbxproj', 'w').write(out)
br = lambda k: f'<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="{ID("target:" + T[k][0])}" BuildableName="{prod[k].split(":")[1]}" BlueprintName="{T[k][0]}" ReferencedContainer="container:PiedmontPlanner.xcodeproj"/>'
open(D + '/xcshareddata/xcschemes/PiedmontPlanner.xcscheme', 'w').write(f'''<?xml version="1.0" encoding="UTF-8"?>
<Scheme LastUpgradeVersion="2600" version="1.7">
   <BuildAction parallelizeBuildables="YES" buildImplicitDependencies="YES">
      <BuildActionEntries>
         <BuildActionEntry buildForTesting="YES" buildForRunning="YES" buildForProfiling="YES" buildForArchiving="YES" buildForAnalyzing="YES">{br("App")}</BuildActionEntry>
      </BuildActionEntries>
   </BuildAction>
   <TestAction buildConfiguration="Debug" selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB" selectedLauncherIdentifier="Xcode.DebuggerFoundation.Launcher.LLDB" shouldUseLaunchSchemeArgsEnv="YES">
      <Testables>
         <TestableReference skipped="NO">{br("Tests")}</TestableReference>
         <TestableReference skipped="NO">{br("UITests")}</TestableReference>
      </Testables>
   </TestAction>
   <LaunchAction buildConfiguration="Debug" selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB" selectedLauncherIdentifier="Xcode.DebuggerFoundation.Launcher.LLDB" launchStyle="0" useCustomWorkingDirectory="NO" ignoresPersistentStateOnLaunch="NO" debugDocumentVersioning="YES" debugServiceExtension="internal" allowLocationSimulation="YES">
      <BuildableProductRunnable runnableDebuggingMode="0">{br("App")}</BuildableProductRunnable>
   </LaunchAction>
   <ProfileAction buildConfiguration="Release" shouldUseLaunchSchemeArgsEnv="YES" savedToolIdentifier="" useCustomWorkingDirectory="NO" debugDocumentVersioning="YES">
      <BuildableProductRunnable runnableDebuggingMode="0">{br("App")}</BuildableProductRunnable>
   </ProfileAction>
   <AnalyzeAction buildConfiguration="Debug"/>
   <ArchiveAction buildConfiguration="Release" revealArchiveInOrganizer="YES"/>
</Scheme>
''')
print(len(O), 'objects')
