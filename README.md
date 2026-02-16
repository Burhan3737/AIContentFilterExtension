# AI Content Filter

A browser extension that filters likely AI-generated text and images on webpages.

## Features

- Automatically detects and filters AI-generated content on webpages
- Works across all websites
- Lightweight and efficient content filtering
- Simple popup interface for extension settings

## Installation

### Chrome / Edge / Brave

1. Download or clone this repository
2. Open your browser and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked" and select the extension folder
5. The extension will now be active in your browser

### Firefox

1. Download or clone this repository
2. Open Firefox and navigate to `about:debugging`
3. Click "This Firefox" → "Load Temporary Add-on"
4. Select the `manifest.json` file from the extension folder

## File Structure

```
ai-content-filter/
├── manifest.json       # Extension manifest
├── content.js          # Main content script
├── detector.js         # AI content detection logic
├── rules.js            # Filtering rules
├── styles.css          # Styling for filtered content
└── popup/
    ├── popup.html      # Popup UI
    ├── popup.css       # Popup styles
    └── popup.js        # Popup functionality
```

## Usage

Once installed, the extension will automatically:
- Scan webpages for AI-generated text and images
- Apply filtering based on detection rules
- Display results with visual indicators

Click the extension icon in your browser toolbar to access settings and view statistics.

## Development

### Local Development

1. Make changes to the source files
2. Reload the extension in `chrome://extensions/` (click the refresh icon)
3. Test your changes on various websites

### Code Structure

- **content.js**: Injected into webpages to scan and filter content
- **detector.js**: Contains the detection algorithms for identifying AI content
- **rules.js**: Defines the rules and patterns for filtering
- **popup/**: User interface for extension settings

## Permissions

- **storage**: To save user preferences
- **host_permissions**: To access webpage content for scanning

## Browser Support

- Chrome (Manifest V3)
- Edge
- Brave
- Firefox (may require minor adjustments)

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.
