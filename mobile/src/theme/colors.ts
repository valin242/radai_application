export const colors = {
  background: {
    primary: '#FFFFFF', // Pages
    card: '#FFFFFF', // Lifted off the page by `shadows.card`
    field: '#F3F6FC', // Inputs, chips and other controls inside cards
    selected: '#E8EEFC',
  },

  // Navy: main actions, selected states and the one feature card per screen
  accent: {
    primary: '#1E3A8A',
    soft: '#475D9F', // The player: primary at 82% over white. Any lighter and small text gets hard to read.
    glow: '#5B86EE', // Bright spot in the backdrop behind the story cards
  },

  text: {
    primary: '#0B1736',
    secondary: '#55617D',
  },

  // Anything drawn on top of navy
  onAccent: {
    primary: '#FFFFFF',
    secondary: '#C9D6F7',
    card: 'rgba(255, 255, 255, 0.82)', // See-through cards. Any lower and small gray text gets hard to read.
    track: 'rgba(255, 255, 255, 0.24)',
  },

  border: '#E2E8F3',

  status: {
    error: '#B42318',
    errorBackground: '#FDEEEC',
    success: '#17694A',
    successBackground: '#E9F5EF',
  },
};
