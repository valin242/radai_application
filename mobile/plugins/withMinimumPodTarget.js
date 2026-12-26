const { withPodfile } = require('expo/config-plugins');

/**
 * Xcode 27 refuses to build anything set to an iOS version below 15. React Native raises its pods to
 * its own minimum but skips their resource bundles, such as the one in react-native-svg (12.4).
 */

const MARKER = '# withMinimumPodTarget';
const REACT_NATIVE_POST_INSTALL = /^([ \t]*)react_native_post_install\([\s\S]*?^\1\)[ \t]*$/m;

const RAISE_TARGETS = `
    ${MARKER}
    minimum_ios = Gem::Version.new(podfile_properties['ios.deploymentTarget'] || '15.1')
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |build_configuration|
        current = build_configuration.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        next if current.nil? || Gem::Version.new(current) >= minimum_ios
        build_configuration.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = minimum_ios.to_s
      end
    end`;

function raisePodTargets(contents) {
  if (contents.includes(MARKER)) return contents;
  if (!REACT_NATIVE_POST_INSTALL.test(contents)) {
    throw new Error(
      'withMinimumPodTarget: could not find react_native_post_install in the Podfile.'
    );
  }
  return contents.replace(REACT_NATIVE_POST_INSTALL, (call) => `${call}\n${RAISE_TARGETS}`);
}

module.exports = function withMinimumPodTarget(config) {
  return withPodfile(config, (mod) => {
    mod.modResults.contents = raisePodTargets(mod.modResults.contents);
    return mod;
  });
};
