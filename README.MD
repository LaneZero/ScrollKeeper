# ScrollKeeper 📚

A powerful Chrome extension that allows you to save and navigate between scroll positions on any webpage using keyboard shortcuts, visual markers, and enhanced management features.

![ScrollKeeper Demo](https://img.shields.io/badge/version-1.0.2-blue.svg)  
![License](https://img.shields.io/badge/license-MIT-green.svg)  
![Chrome Extension](https://img.shields.io/badge/Chrome%20Extension-Available-orange.svg)

## 🚀 Features

### Core Functionality
- **Save Scroll Positions**: Mark up to 9 scroll positions per page using keyboard shortcuts or context menu
- **Quick Navigation**: Jump between saved positions instantly
- **Visual Markers**: See all your bookmarks as numbered badges on the page
- **Custom Titles**: Add optional titles to your bookmarks for better organization
- **Cross-Session Persistence**: Bookmarks are saved and restored across browser sessions
- **Popup Management**: View, edit, delete, and control visibility of bookmarks through the extension popup
- **Visibility Toggle**: Hide/show all bookmarks (badges, lines, and titles) for a cleaner view (new in 1.0.2)

### Visual Elements
- **Numbered Badges**: Beautiful gradient-styled circular markers showing bookmark numbers
- **Connection Lines**: Elegant flowing lines connecting bookmarks in order
- **Title Bubbles**: Color-coded title displays for easy identification
- **Smooth Animations**: Professional hover effects and transitions
- **Responsive Design**: Adapts to different screen sizes and themes
- **Visibility Control**: Toggle bookmark visibility via shortcut or popup checkbox (new in 1.0.2)

### Keyboard Shortcuts

#### Mac Users
- **Save Bookmark**: `Option + 1-9` (saves current scroll position to slot 1-9)
- **Jump to Bookmark**: `1-9` (jumps to saved position in slot 1-9)
- **Go Back**: `Option + 0` (returns to previous scroll position)
- **Toggle All Titles**: `Ctrl + Alt + Shift + Q` (show/hide all bookmark titles)
- **Toggle Bookmark Visibility**: `Command + Option + V` (hide/show all bookmarks; new in 1.0.2)

#### Windows/Linux Users
- **Save Bookmark**: `Windows Key + 1-9` (saves current scroll position to slot 1-9)
- **Jump to Bookmark**: `Alt + 1-9` (jumps to saved position in slot 1-9)
- **Go Back**: `Windows Key + 0` (returns to previous scroll position)
- **Toggle All Titles**: `Ctrl + Alt + Shift + Q` (show/hide all bookmark titles)
- **Toggle Bookmark Visibility**: `Ctrl + Alt + V` (hide/show all bookmarks; new in 1.0.2)

### Context Menu Options
- **Right-click on page** → "Mark this scroll position" (saves to next available slot)
- **Right-click on extension icon** → "About ScrollKeeper" (opens about page)

## 🎨 Visual Design

### Color Scheme
- **Bookmarks**: Purple gradient (`#6366f1` → `#8b5cf6`)
- **Individual Titles**: Orange gradient (`#f59e0b` → `#f97316`) 
- **Global Titles**: Green gradient (`#10b981` → `#059669`)
- **Connection Lines**: Flowing purple gradient with shimmer effect
- **Save Indicator**: Bright green pulse (`#00e676`)

### Interactive Elements
- **Hover Effects**: Bookmarks scale and glow on hover
- **Click Feedback**: Smooth scaling animations
- **Title Toggle**: Click any bookmark to show/hide its title
- **Visibility Feedback**: On-screen notification when toggling visibility

## 📋 How to Use

### Basic Usage
1. **Navigate** to any webpage
2. **Scroll** to the position you want to bookmark
3. **Press** the save shortcut (e.g., `Option + 1` on Mac, `Windows + 1` on PC)
4. **Enter** an optional title when prompted (max 30 characters)
5. **See** the visual bookmark appear on the page
6. **Jump** to the bookmark anytime using the corresponding number key

### Managing Bookmarks
1. **Open** the extension popup by clicking the ScrollKeeper icon
2. **View** all bookmarks for the current page
3. **Click** any bookmark in the list to jump to it
4. **Edit** titles using the ✏️ button
5. **Delete** bookmarks using the 🗑️ button
6. **Toggle Visibility** using the "Show Bookmarks" checkbox (new in 1.0.2)

### Advanced Features
- **Title Visibility**: Use `Ctrl + Alt + Shift + Q` to toggle all titles on/off
- **Bookmark Visibility**: Use shortcut or popup checkbox to hide/show all markers (new in 1.0.2)
- **Quick Save**: Right-click anywhere on a page to save the current position
- **Visual Navigation**: Click directly on bookmark badges to see their titles

## 🎥 Video Tutorial

Watch our step-by-step tutorial on YouTube:  
[Learn How to Use ScrollKeeper](LEARN%20YOUTUBE.com)

## ⚙️ Installation

### From Chrome Web Store
1. Visit the [Chrome WebStore](https://chromewebstore.google.com/detail/scrollkeeper-for-browsers/nkjglnfcjfpfjjmpdfljdddbjnoepppa?authuser=0&hl=en)
2. Search for "ScrollKeeper"
3. Click "Add to Chrome"
4. Confirm the installation

### Manual Installation (Developer Mode)
1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension folder
5. The extension should now appear in your toolbar

## 🔧 Technical Details

### File Structure
```
ScrollKeeper/
├── manifest.json          # Extension configuration
├── background.js          # Service worker for context menus
├── content.js            # Main functionality and UI logic
├── popup.html            # Extension popup interface
├── popup.js             # Popup functionality
├── styles.css           # Visual styling and animations
├── about.html           # About page
├── tutorial.html        # Tutorial page
└── icons/              # Extension icons
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

### Storage System
- Uses Chrome's `chrome.storage.local` API
- Bookmarks are stored per page (origin + pathname)
- Data structure: `{ pageKey: { slotNumber: { y, percentage, title } } }`
- Additional key for visibility state (new in 1.0.2)
- Percentage-based positioning ensures accuracy across page resizes

### Positioning Algorithm
The extension uses a dual positioning system:
1. **Percentage-based**: Primary method that calculates scroll position as percentage of total scrollable area
2. **Pixel-based**: Secondary method for backward compatibility

This ensures bookmarks remain accurate even when:
- Page content changes
- Browser window is resized
- Device orientation changes

## 🚫 Limitations

### Technical Limitations
- **Maximum 9 bookmarks** per page (slots 1-9)
- **Page-specific storage**: Different URLs have separate bookmark sets
- **Scrollable content only**: No effect on pages without scrollable content
- **Same-origin policy**: Cannot access data across different domains

### Browser Compatibility
- **Chrome/Chromium only**: Built specifically for Chrome extension API
- **Manifest V3**: Uses modern Chrome extension architecture
- **Minimum Chrome version**: Requires Chrome 88+ for full functionality

### Potential Conflicts
- **Keyboard shortcuts**: May conflict with existing page or browser shortcuts (use popup as alternative)
- **Dynamic content**: Bookmarks may become inaccurate on pages with dynamically loading content
- **Iframe limitations**: Limited functionality within embedded frames

### Performance Considerations
- **Large pages**: Very long pages may experience slight delays in marker rendering
- **Many bookmarks**: Performance impact increases with more bookmarks per page
- **Mobile devices**: Touch-based interaction may be less precise than desktop use

## 🐛 Known Issues

### Minor Issues
- **Shortcut conflicts**: Some websites may override the default shortcuts
- **Dynamic pages**: Bookmarks may shift on pages with auto-loading content
- **PDF files**: Limited functionality in PDF viewer
- **Print preview**: Markers not visible in print mode

### Workarounds
- **Shortcut conflicts**: Use context menu or popup checkbox as alternative
- **Dynamic content**: Re-save bookmarks after content loads
- **Mobile use**: Use popup interface for better touch interaction

## 🔐 Privacy & Permissions

### Required Permissions
- **activeTab**: Access current tab for scroll position detection
- **storage**: Save bookmark data locally
- **contextMenus**: Add right-click menu options
- **scripting**: Inject content scripts for functionality

### Data Privacy
- **Local storage only**: All data stored locally on your device
- **No data transmission**: Extension never sends data to external servers
- **No tracking**: No analytics or user behavior tracking
- **Open source**: Code is transparent and auditable

## 🛠️ Development

### Building from Source
```bash
# Clone the repository
git clone https://github.com/LaneZero/ScrollKeeper.git

# Navigate to directory
cd ScrollKeeper

# Load in Chrome
# 1. Open chrome://extensions/
# 2. Enable Developer mode
# 3. Click "Load unpacked"
# 4. Select the ScrollKeeper folder
```

### File Modifications
- **manifest.json**: Extension configuration and permissions
- **content.js**: Core functionality and keyboard handling
- **styles.css**: Visual styling and animations
- **popup.js**: Popup interface logic
- **background.js**: Context menu and installation handling

## 📝 Changelog

### Version 1.0.2 (August 2025)
- **New Feature**: Added bookmark visibility toggle (hide/show all markers) via keyboard shortcut (Ctrl + Alt + V on Windows/Linux, Command + Option + V on Mac) and popup checkbox
- **Enhancements**: Cross-platform shortcut handling improved for better compatibility on Mac, Windows, and Linux
- **Fixes**: Resolved shortcut conflicts and positioning issues on resize/dynamic content
- **Updates**: Tutorial and documentation updated with new features
- **Other**: Minor CSS tweaks for better z-index and fixed positioning

### Version 1.0.1
- Added custom title editing in popup
- Improved visual feedback with animations
- Fixed positioning bugs on page resize

### Version 1.0.0
- Initial release
- Basic save and jump functionality
- Visual markers and connection lines
- Popup management interface
- Keyboard shortcuts
- Context menu integration

## 🤝 Contributing

Contributions are welcome! Please feel free to submit pull requests or open issues for bugs and feature requests.

### Development Guidelines
- Follow existing code style and conventions
- Test thoroughly on different page types
- Ensure backward compatibility
- Update documentation for new features

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**LaneZero**
- GitHub: [@LaneZero](https://github.com/LaneZero)
- Project: [ScrollKeeper](https://github.com/LaneZero/ScrollKeeper)

## 🆘 Problem?

If you encounter any issues or have questions:
1. Check the [Known Issues](#-known-issues) section
2. Review the [Tutorial](tutorial.html) for usage help
3. Open an issue on GitHub
4. Check existing issues for similar problems

## ⭐ Acknowledgments

- Chrome Extension API documentation
- Modern CSS gradient and animation techniques
- User feedback and feature requests
- Open source community contributions

## 💰 Support the Project

If you find this project helpful, consider:

- ⭐ Starring the repository
- ☕ [Buying me a coffee](https://www.coffeete.ir/AhmadR3zA)
- 🐛 Reporting issues
- 🤝 Contributing to the codebase

<details markdown="1"> <summary> <h3> # Supported Cryptocurrencies and Networks
</h3></summary>

### Networks:

-   **Bitcoin**
    -   Network: `BTC`
    -   Address: `bc1q5tl36qpk27hf7upl8l753xa0gcm57adrvmwgkz`

## Tether (USDT)

### Networks:

-   **Tether USDT**
    
    -   Network: `TRC20`
    -   Address: `TA5pibChqS7CeHiDvfP7V3uQVMynk6SxLq`
-   **Binance Smart Chain (BEP20)**
    
    -   Network: `BSC`
    -   Address: `0x6634E26BA0e323182B7A9a89278E9a7BbCa9aF70`
-   **TRON (TRC20)**
    
    -   Network: `TRX`
    -   Address: `TA5pibChqS7CeHiDvfP7V3uQVMynk6SxLq`
-   **Polygon**
    
    -   Network: `MATIC`
    -   Address: `0x6634E26BA0e323182B7A9a89278E9a7BbCa9aF70`
-   **Solana**
    
    -   Network: `SOL`
    -   Address: `91kuBFEZAnRk8ixsuzAQnAVvtzLAsQpPFRsfe285ZKUC`
-   **Ethereum**
    
    -   Network: `Ethereum TRC20`
    -   Address: `0x6634E26BA0e323182B7A9a89278E9a7BbCa9aF70`

</details>
