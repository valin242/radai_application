const { withAppDelegate, withInfoPlist } = require('expo/config-plugins');

/**
 * Apps built with the iOS 27 SDK crash at launch unless they use scenes, which Expo only sets up from
 * SDK 58. Remove this plugin when upgrading to a version that creates its own SceneDelegate.
 */

const START_IN_APP_DELEGATE =
  /^[ \t]*window = UIWindow\(frame: UIScreen\.main\.bounds\)\s*factory\.startReactNative\([\s\S]*?launchOptions: launchOptions\)[ \t]*$/m;

const SCENE_DELEGATE = `
@objc(SceneDelegate)
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  private var appDelegate: AppDelegate? {
    UIApplication.shared.delegate as? AppDelegate
  }

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene, let appDelegate else { return }

    // A link that opened the app arrives here, not in the app delegate's launch options
    var launchOptions: [UIApplication.LaunchOptionsKey: Any] = [:]
    if let url = connectionOptions.urlContexts.first?.url {
      launchOptions[.url] = url
    }
    if let userActivity = connectionOptions.userActivities.first {
      launchOptions[.userActivityDictionary] = [
        "UIApplicationLaunchOptionsUserActivityTypeKey": userActivity.activityType,
        "UIApplicationLaunchOptionsUserActivityKey": userActivity,
      ]
    }

    let window = UIWindow(windowScene: windowScene)
    self.window = window
    appDelegate.window = window
    appDelegate.reactNativeFactory?.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
  }

  // Links opened while the app is running
  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    for context in URLContexts {
      _ = appDelegate?.application(UIApplication.shared, open: context.url, options: [:])
    }
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    _ = appDelegate?.application(
      UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
  }
}
`;

function addSceneDelegate(contents) {
  if (contents.includes('UIWindowSceneDelegate')) return contents;
  if (!START_IN_APP_DELEGATE.test(contents)) {
    throw new Error(
      'withIosScenes: AppDelegate.swift no longer starts React Native the way this plugin expects. ' +
        'Expo may now support scenes itself, in which case remove the plugin from app.json.'
    );
  }
  return (
    contents.replace(START_IN_APP_DELEGATE, '    // SceneDelegate creates the window') +
    SCENE_DELEGATE
  );
}

module.exports = function withIosScenes(config) {
  config = withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default',
            UISceneDelegateClassName: 'SceneDelegate',
          },
        ],
      },
    };
    return mod;
  });

  return withAppDelegate(config, (mod) => {
    mod.modResults.contents = addSceneDelegate(mod.modResults.contents);
    return mod;
  });
};
