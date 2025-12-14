# 🚀 Smooth Scroll Library

[![npm version](https://badge.fury.io/js/%40yourname%2Fsmooth-scroll.svg)](https://www.npmjs.com/package/@yourname/smooth-scroll)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Advanced smooth scrolling library with momentum physics, section snapping, and high-performance animations. Inspired by Lenis and Locomotive Scroll.

## ✨ Features

- 🎯 **Smooth Scrolling** - Buttery smooth scroll experience
- ⚡ **Performance Optimized** - 60 FPS guaranteed with GPU acceleration
- 📱 **Touch Support** - Works seamlessly on mobile devices
- 🎨 **Momentum Physics** - Realistic velocity and friction calculations
- 📍 **Section Snapping** - Auto-snap to sections when scrolling stops
- 🔄 **Direction Detection** - Track scroll direction (up/down)
- 🎭 **Parallax Ready** - Easy integration with parallax effects
- 🪶 **Lightweight** - Only ~3KB gzipped
- 🔧 **Highly Configurable** - Extensive options for customization
- 📦 **No Dependencies** - Pure vanilla JavaScript

## 📦 Installation

### NPM
```bash
npm install @ziko-scrolling/smooth-scroll
```

### CDN
```html
  <link rel="stylesheet" href="scroll.min.css">

<script src="https://unpkg.com/@ziko-scrolling/smooth-scroll@latest/dist/scroll.min.js"></script>
```

## 🚀 Quick Start

### Basic Usage

```javascript
import SmoothScroll from '@ziko-scrolling/smooth-scroll';

const scroll = new SmoothScroll({
  smooth: true,
  duration: 1.2
});
```

### HTML Setup

```html
<!DOCTYPE html>
<html>
<head>
  <script src="path/to/scroll.min.js"></script>
</head>
<body>
  <div id="content">
    <section>Section 1</section>
    <section>Section 2</section>
    <section>Section 3</section>
  </div>

  <script>
    const scroll = new SmoothScroll({
      content: document.getElementById('content')
    });
  </script>
</body>
</html>
```

## ⚙️ Configuration

### All Options

```javascript
const scroll = new SmoothScroll({
  // Core options
  smooth: true,                    // Enable smooth scrolling
  direction: 'vertical',           // 'vertical' or 'horizontal'
  
  // Performance
  lerp: 0.1,                       // Linear interpolation factor (0-1)
  friction: 0.92,                  // Friction coefficient (0-1)
  
  // Behavior
  wheelMultiplier: 1,              // Scroll speed multiplier
  touchMultiplier: 2,              // Touch scroll speed multiplier
  smoothTouch: true,               // Enable smooth scrolling on touch
  
  // Snapping
  snapToSection: false,            // Auto-snap to sections
  snapDuration: 0.8,               // Snap animation duration
  
  // Elements
  wrapper: window,                 // Scroll wrapper element
  content: document.documentElement, // Content element
  
  // Callbacks
  onScroll: (data) => {},          // Called during scroll
  onStop: (data) => {},            // Called when scroll stops
  onStart: () => {}                // Called on initialization
});
```

### Option Details

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `smooth` | Boolean | `true` | Enable/disable smooth scrolling |
| `direction` | String | `'vertical'` | Scroll direction |
| `lerp` | Number | `0.1` | Smoothness factor (lower = smoother) |
| `friction` | Number | `0.92` | Momentum decay rate |
| `wheelMultiplier` | Number | `1` | Mouse wheel sensitivity |
| `touchMultiplier` | Number | `2` | Touch scroll sensitivity |
| `smoothTouch` | Boolean | `true` | Enable smooth scroll on mobile |
| `snapToSection` | Boolean | `false` | Auto-snap to nearest section |

## 📖 API Reference

### Methods

#### `scrollTo(target, options)`
Scroll to a specific position or element.

```javascript
// Scroll to position (pixels)
scroll.scrollTo(1000);

// Scroll to element (selector)
scroll.scrollTo('#section-2');

// Scroll to element (DOM element)
const element = document.querySelector('#section-2');
scroll.scrollTo(element);

// With offset
scroll.scrollTo('#section-2', { offset: -100 });
```

#### `start()`
Enable smooth scrolling.

```javascript
scroll.start();
```

#### `stop()`
Disable smooth scrolling and return to native scroll.

```javascript
scroll.stop();
```

#### `destroy()`
Clean up and remove all event listeners.

```javascript
scroll.destroy();
```

### Properties

#### `scroll`
Get current scroll position.

```javascript
console.log(scroll.scroll); // 1234.56
```

#### `limit`
Get maximum scroll position.

```javascript
console.log(scroll.limit); // 5000
```

#### `progress`
Get scroll progress (0 to 1).

```javascript
console.log(scroll.progress); // 0.5 (50%)
```

#### `velocity`
Get current scroll velocity.

```javascript
console.log(scroll.velocity); // 12.34
```

#### `isScrolling`
Check if currently scrolling.

```javascript
console.log(scroll.isScrolling); // true or false
```

## 🎯 Examples

### Progress Indicator

```javascript
const progressBar = document.querySelector('.progress-bar');

const scroll = new SmoothScroll({
  onScroll: (data) => {
    progressBar.style.width = (data.progress * 100) + '%';
  }
});
```

### Direction Detection

```javascript
const scroll = new SmoothScroll({
  onScroll: (data) => {
    if (data.direction === 'down') {
      console.log('Scrolling down');
    } else {
      console.log('Scrolling up');
    }
  }
});
```

### Section Snapping

```javascript
const scroll = new SmoothScroll({
  snapToSection: true,
  snapDuration: 0.8,
  onStop: (data) => {
    console.log('Snapped to position:', data.scroll);
  }
});
```

### Parallax Effect

```javascript
const scroll = new SmoothScroll({
  onScroll: (data) => {
    const parallaxElements = document.querySelectorAll('[data-speed]');
    
    parallaxElements.forEach(el => {
      const speed = parseFloat(el.dataset.speed);
      const yPos = data.scroll * speed;
      el.style.transform = `translateY(${yPos}px)`;
    });
  }
});
```

### Toggle Smooth Scroll

```javascript
const toggleButton = document.querySelector('#toggle');
let isSmooth = true;

toggleButton.addEventListener('click', () => {
  if (isSmooth) {
    scroll.stop();
    toggleButton.textContent = 'Enable Smooth Scroll';
  } else {
    scroll.start();
    toggleButton.textContent = 'Disable Smooth Scroll';
  }
  isSmooth = !isSmooth;
});
```

## 🎨 CSS Requirements

For smooth scrolling to work properly, make sure your CSS is set up correctly:

```css
body {
  margin: 0;
  padding: 0;
}

/* Required for fixed positioning */
html {
  overflow: hidden;
}

/* Your content wrapper */
#content {
  width: 100%;
}
```

## 🔧 Advanced Usage

### Custom Easing Functions

```javascript
const scroll = new SmoothScroll({
  easing: (t) => {
    // Custom easing function
    return t < 0.5 
      ? 4 * t * t * t 
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
});
```

### Integration with GSAP

```javascript
import gsap from 'gsap';

const scroll = new SmoothScroll({
  onScroll: (data) => {
    gsap.to('.element', {
      y: data.scroll * 0.5,
      duration: 0.3
    });
  }
});
```

## 🐛 Troubleshooting

### Scroll not working?
- Make sure `overflow: hidden` is set on the `<html>` element
- Check that your content has a defined height
- Verify that JavaScript is loaded after the DOM

### Performance issues?
- Reduce the `lerp` value for smoother but slower scrolling
- Increase `lerp` for faster but less smooth scrolling
- Disable `smoothTouch` on mobile if needed

### Conflicts with other libraries?
- Call `destroy()` before initializing other scroll libraries
- Use the `wrapper` option to target a specific container

## 📱 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile Safari (iOS 12+)
- Chrome Mobile (Android 5+)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Inspired by [Lenis](https://github.com/studio-freight/lenis)

## 📞 Support

- 📧 Email: ziadbobo78@gmail.com

---

Made with ❤️ by [Your Name](https://github.com/ZiadMahmoudas)