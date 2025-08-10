# ScrollKeeper 📚

A powerful Chrome extension that allows you to save and navigate between scroll positions on any webpage using keyboard shortcuts and visual markers.

![ScrollKeeper Demo](https://img.shields.io/badge/version-1.0.1-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Chrome Extension](https://img.shields.io/badge/Chrome%20Extension-Available-orange.svg)

## 🚀 Features

### Core Functionality
- **Save Scroll Positions**: Mark up to 9 scroll positions per page using keyboard shortcuts
- **Quick Navigation**: Jump between saved positions instantly
- **Visual Markers**: See all your bookmarks as numbered badges on the page
- **Custom Titles**: Add optional titles to your bookmarks for better organization
- **Cross-Session Persistence**: Bookmarks are saved and restored across browser sessions
- **Popup Management**: View, edit, and delete bookmarks through the extension popup

### Visual Elements
- **Numbered Badges**: Beautiful gradient-styled circular markers showing bookmark numbers
- **Connection Lines**: Elegant flowing lines connecting bookmarks in order
- **Title Bubbles**: Color-coded title displays for easy identification
- **Smooth Animations**: Professional hover effects and transitions
- **Responsive Design**: Adapts to different screen sizes and themes

### Keyboard Shortcuts

#### Mac Users
- **Save Bookmark**: `Option + 1-9` (saves current scroll position to slot 1-9)
- **Jump to Bookmark**: `1-9` (jumps to saved position in slot 1-9)
- **Go Back**: `Option + 0` (returns to previous scroll position)
- **Toggle All Titles**: `Ctrl + Alt + Shift + Q` (show/hide all bookmark titles)

#### Windows/Linux Users
- **Save Bookmark**: `Windows Key + 1-9` (saves current scroll position to slot 1-9)
- **Jump to Bookmark**: `Alt + 1-9` (jumps to saved position in slot 1-9)
- **Go Back**: `Windows Key + 0` (returns to previous scroll position)
- **Toggle All Titles**: `Ctrl + Alt + Shift + Q` (show/hide all bookmark titles)

### Context Menu Options
- **Right-click on page** → "Mark this scroll position" (saves to next available slot)
- **Right-click on extension icon** → "About ScrollKeeper" (opens about page)

## 🎨 Visual Design

### Color Scheme
- **Bookmarks**: Purple gradient (`#667eea` → `#764ba2`)
- **Individual Titles**: Orange gradient (`#ff6b35` → `#f7931e`) 
- **Global Titles**: Teal gradient (`#11998e` → `#38ef7d`)
- **Connection Lines**: Flowing purple gradient with shimmer effect
- **Save Indicator**: Bright green pulse (`#00e676`)

### Interactive Elements
- **Hover Effects**: Bookmarks scale and rotate slightly on hover
- **Click Feedback**: Smooth scaling animations
- **Title Toggle**: Click any bookmark to show/hide its title
- **Shimmer Effects**: Subtle animations on connection lines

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

### Advanced Features
- **Title Visibility**: Use `Ctrl + Alt + Shift + Q` to toggle all titles on/off
- **Quick Save**: Right-click anywhere on a page to save the current position
- **Visual Navigation**: Click directly on bookmark badges to see their titles

## ⚙️ Installation

### From Chrome Web Store
1. Visit the Chrome Web Store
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
- **Keyboard shortcuts**: May conflict with existing page or browser shortcuts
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
- **Shortcut conflicts**: Use context menu as alternative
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

## 🆘 Support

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