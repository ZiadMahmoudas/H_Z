class HM_ZM {
    constructor(options = {}) {
        this.options = {
            lerp: options.lerp || 0.08,
            wheelMultiplier: options.wheelMultiplier || 1.2,
            touchMultiplier: options.touchMultiplier || 2,
            middleMouseMultiplier: options.middleMouseMultiplier || 2.5,
            infinite: options.infinite || false,
            smoothWheel: options.smoothWheel !== false,
            smoothTouch: options.smoothTouch !== false,
            syncNativeScroll: false,
            smooth: options.smooth !== undefined ? options.smooth : true,
            showScrollbar: options.showScrollbar !== undefined ? options.showScrollbar : true, // ⚠️ تغيير لـ true
            useTransform: false,
            enableDrag: options.enableDrag !== false,
            dragMultiplier: options.dragMultiplier || 1.5,
            enableClickScroll: options.enableClickScroll !== false,
            clickScrollAmount: options.clickScrollAmount || 100,
            enableNativeScrollbar: options.enableNativeScrollbar !== false, // ⚠️ NEW: السماح بالـ scrollbar الأصلي
            scrollbarInteractive: options.scrollbarInteractive !== false, // ⚠️ NEW: السماح بالتفاعل مع الـ scrollbar
            ...options
        };
        
        // Scroll values
        this.targetScroll = window.pageYOffset || document.documentElement.scrollTop;
        this.currentScroll = this.targetScroll;
        this.lastScroll = this.currentScroll;
        this.velocity = 0;
        this.direction = 0;
        this.rafId = null;
        this.isScrolling = false;
        
        // Performance
        this.lastTime = 0;
        
        // DOM
        this.html = document.documentElement;
        this.body = document.body;
        
        // Mouse & Touch
        this.touchStart = null;
        this.middleMouseStart = null;
        this.isMiddleMouseDragging = false;
        this.wheelTimeout = null;
        
        // Mouse Drag variables
        this.isMouseDragging = false;
        this.mouseDragStart = null;
        this.lastDragPosition = null;
        this.dragVelocity = 0;
        
        // Click handling
        this.clickStartTime = 0;
        this.clickStartY = 0;
        this.clickTimeout = null;
        this.isClicking = false;
        
        // ⚠️ NEW: Scrollbar handling
        this.isScrollbarInteraction = false;
        this.scrollbarTimeout = null;
        this.lastNativeScroll = 0;
        
        // Dimensions
        this.dimensions = { width: 0, height: 0, scrollHeight: 0 };
        this.limit = 0;
        
        // GSAP Integration
        this.originalScroll = null;
        this.originalScrollTo = null;
        this.isUsingOriginalScroll = false;
        
        // Bind
        this.onWheel = this.onWheel.bind(this);
        this.onMouseDown = this.onMouseDown.bind(this);
        this.onMouseMove = this.onMouseMove.bind(this);
        this.onMouseUp = this.onMouseUp.bind(this);
        this.onTouchStart = this.onTouchStart.bind(this);
        this.onTouchMove = this.onTouchMove.bind(this);
        this.onTouchEnd = this.onTouchEnd.bind(this);
        this.onResize = this.onResize.bind(this);
        this.raf = this.raf.bind(this);
        this.onKeyDown = this.onKeyDown.bind(this);
        this.onClick = this.onClick.bind(this);
        this.onContextMenu = this.onContextMenu.bind(this);
        this.onNativeScroll = this.onNativeScroll.bind(this); // ⚠️ NEW
        this.onScrollbarInteraction = this.onScrollbarInteraction.bind(this); // ⚠️ NEW
        
        this.init();
    }
    
    init() {
        console.log('🚀 HM_ZM Natural Scroll - Native Scrollbar Enabled');
        
        // حفظ الدوال الأصلية
        this.originalScroll = window.scroll;
        this.originalScrollTo = window.scrollTo;
        
        // إعداد الـ DOM
        this.setupDOM();
        
        // حساب الأبعاد
        this.onResize();
        
        // إضافة الإيفينتس
        this.addEventListeners();
        
        // بدء الـ RAF
        this.start();
        
    }
    
    setupDOM() {
        // Add class for styling
        this.html.classList.add('hm-zm-natural');
        
        // ⚠️ مهم: السماح بالـ scrollbar الأصلي إذا كان مفعلاً
        if (this.options.enableNativeScrollbar) {
            // لا نخفي الـ scrollbar
            this.html.style.overflowY = 'auto';
            this.body.style.overflowY = 'auto';
            this.html.style.scrollBehavior = 'auto';
        } else {
            // إخفاء الـ scrollbar إذا طلبت
            this.html.style.scrollBehavior = 'auto';
            // إضافة CSS لإخفاء الـ scrollbar
            const hideStyle = document.createElement('style');
            hideStyle.textContent = `
                .hm-zm-natural::-webkit-scrollbar {
                    display: none;
                }
                .hm-zm-natural {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `;
            document.head.appendChild(hideStyle);
        }
        
        // ✅ إضافة style للسحب والنقر
        const style = document.createElement('style');
        style.textContent = `
            .hm-zm-natural.hm-zm-dragging,
            .hm-zm-natural.hm-zm-click-scrolling {
                cursor: grabbing !important;
                user-select: none !important;
            }
            
            .hm-zm-natural.hm-zm-dragging *,
            .hm-zm-natural.hm-zm-click-scrolling * {
                cursor: grabbing !important;
            }
            
            /* Scroll indicator */
            .hm-zm-scroll-indicator {
                position: fixed;
                bottom: 20px;
                right: 20px;
                width: 50px;
                height: 50px;
                background: rgba(102, 126, 234, 0.8);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-size: 24px;
                z-index: 9999;
                opacity: 0;
                transition: opacity 0.3s;
                pointer-events: none;
            }
            
            .hm-zm-scroll-indicator.show {
                opacity: 1;
            }
            
            .hm-zm-scroll-indicator.up {
                background: rgba(102, 126, 234, 0.8);
            }
            
            .hm-zm-scroll-indicator.down {
                background: rgba(118, 75, 162, 0.8);
            }
            
            /* Native scrollbar styling */
            .hm-zm-natural::-webkit-scrollbar {
                width: 12px;
            }
            
            .hm-zm-natural::-webkit-scrollbar-track {
                background: rgba(0, 0, 0, 0.1);
                border-radius: 6px;
            }
            
            .hm-zm-natural::-webkit-scrollbar-thumb {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                border-radius: 6px;
                border: 2px solid rgba(0,0,0,0.1);
            }
            
            .hm-zm-natural::-webkit-scrollbar-thumb:hover {
                background: linear-gradient(135deg, #764ba2 0%, #667eea 100%);
            }
            
            /* Firefox */
            .hm-zm-natural {
                scrollbar-width: thin;
                scrollbar-color: #667eea rgba(0,0,0,0.1);
            }
        `;
        document.head.appendChild(style);
        
        // ✅ إنشاء مؤشر التمرير
        this.createScrollIndicator();
    }
    
    createScrollIndicator() {
        this.scrollIndicator = document.createElement('div');
        this.scrollIndicator.className = 'hm-zm-scroll-indicator';
        this.scrollIndicator.innerHTML = '⬆️';
        document.body.appendChild(this.scrollIndicator);
    }
    
    showScrollIndicator(direction) {
        this.scrollIndicator.classList.remove('up', 'down');
        this.scrollIndicator.classList.add(direction);
        this.scrollIndicator.classList.add('show');
        
        if (direction === 'up') {
            this.scrollIndicator.innerHTML = '⬆️';
            this.scrollIndicator.style.bottom = '20px';
        } else {
            this.scrollIndicator.innerHTML = '⬇️';
            this.scrollIndicator.style.bottom = '80px';
        }
        
        clearTimeout(this.indicatorTimeout);
        this.indicatorTimeout = setTimeout(() => {
            this.scrollIndicator.classList.remove('show');
        }, 1000);
    }
    
    addEventListeners() {
        // Mouse events
        window.addEventListener('wheel', this.onWheel, { passive: false });
        document.addEventListener('mousedown', this.onMouseDown, { passive: false });
        document.addEventListener('mousemove', this.onMouseMove, { passive: false });
        document.addEventListener('mouseup', this.onMouseUp, { passive: true });
        document.addEventListener('click', this.onClick, { passive: false });
        document.addEventListener('contextmenu', this.onContextMenu, { passive: false });
        
        // Touch events
        window.addEventListener('touchstart', this.onTouchStart, { passive: false });
        window.addEventListener('touchmove', this.onTouchMove, { passive: false });
        window.addEventListener('touchend', this.onTouchEnd, { passive: true });
        
        // ⚠️ NEW: Native scroll events for scrollbar
        if (this.options.enableNativeScrollbar && this.options.scrollbarInteractive) {
            window.addEventListener('scroll', this.onNativeScroll, { passive: true });
            document.addEventListener('mousedown', this.onScrollbarInteraction, { capture: true });
        }
        
        // Other events
        window.addEventListener('resize', this.onResize, { passive: true });
        document.addEventListener('keydown', this.onKeyDown, { passive: false });
    }
    
    // ⚠️ NEW: Handle native scroll from scrollbar
    onNativeScroll(e) {
        if (this.isScrollbarInteraction) {
            // إذا كان المستخدم يتفاعل مع الـ scrollbar
            const currentScroll = window.pageYOffset || document.documentElement.scrollTop;
            
            // حساب الفرق
            const diff = currentScroll - this.lastNativeScroll;
            
            // إذا كان الفرق كبير، يبقى ده scrollbar interaction
            if (Math.abs(diff) > 5) {
                // تحديث القيم الداخلية
                this.targetScroll = currentScroll;
                this.currentScroll = currentScroll;
                this.isScrolling = true;
                
                // إعادة تعيين الـ timeout
                clearTimeout(this.scrollbarTimeout);
                this.scrollbarTimeout = setTimeout(() => {
                    this.isScrollbarInteraction = false;
                    this.isScrolling = false;
                }, 300);
            }
            
            this.lastNativeScroll = currentScroll;
        }
    }
    
    // ⚠️ NEW: Detect scrollbar interaction
    onScrollbarInteraction(e) {
        // اكتشف إذا كان النقر على الـ scrollbar
        const viewportWidth = window.innerWidth;
        const clickX = e.clientX;
        const scrollbarWidth = 17; // عرض الـ scrollbar التقريبي
        
        // إذا كان النقر بالقرب من الحافة اليمنى (منطقة الـ scrollbar)
        const isClickOnScrollbar = clickX > viewportWidth - scrollbarWidth;
        
        if (isClickOnScrollbar && this.options.scrollbarInteractive) {
            this.isScrollbarInteraction = true;
            this.lastNativeScroll = window.pageYOffset || document.documentElement.scrollTop;
            
            console.log('📊 Scrollbar interaction detected');
            
            // السماح للـ native scroll بالعمل
            setTimeout(() => {
                // تحديث القيم بعد تفاعل الـ scrollbar
                const newScroll = window.pageYOffset || document.documentElement.scrollTop;
                this.targetScroll = newScroll;
                this.currentScroll = newScroll;
                this.isScrolling = true;
            }, 50);
        }
    }
    
    onResize() {
        clearTimeout(this.resizeTimeout);
        this.resizeTimeout = setTimeout(() => {
            this.calculateDimensions();
        }, 100);
    }
    
    calculateDimensions() {
        this.dimensions = {
            width: window.innerWidth,
            height: window.innerHeight,
            scrollHeight: Math.max(
                document.body.scrollHeight,
                document.documentElement.scrollHeight
            )
        };
        
        this.limit = Math.max(0, this.dimensions.scrollHeight - this.dimensions.height);
        
        this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
        this.currentScroll = Math.max(0, Math.min(this.currentScroll, this.limit));
    }
    
    onWheel(e) {
        // ⚠️ إذا كان هناك تفاعل مع الـ scrollbar، اترك السلوك الافتراضي
        if (this.isScrollbarInteraction) {
            return;
        }
        
        if (e.ctrlKey || e.metaKey) return;
        
        e.preventDefault();
        
        let delta = e.deltaY;
        
        if (e.deltaMode === 1) delta *= 40;
        if (e.deltaMode === 2) delta *= this.dimensions.height;
        
        delta *= this.options.wheelMultiplier;
        
        this.targetScroll += delta;
        
        if (!this.options.infinite) {
            this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
        }
        
        this.isScrolling = true;
        
        clearTimeout(this.wheelTimeout);
        this.wheelTimeout = setTimeout(() => {
            this.isScrolling = false;
        }, 100);
    }
    
    onMouseDown(e) {
        // تسجيل وقت وموقع النقر
        this.clickStartTime = Date.now();
        this.clickStartY = e.clientY;
        this.isClicking = true;
        
        clearTimeout(this.clickTimeout);
        this.clickTimeout = setTimeout(() => {
            this.isClicking = false;
        }, 300);
        
        // Middle mouse button
        if (e.button === 1) {
            e.preventDefault();
            e.stopPropagation();
            
            this.isMiddleMouseDragging = true;
            this.middleMouseStart = {
                y: e.clientY,
                scroll: this.targetScroll,
                time: Date.now()
            };
            
            this.body.style.cursor = 'grabbing';
            this.body.style.userSelect = 'none';
            
            this.isScrolling = true;
            return;
        }
        
        // Left mouse button drag
        if (e.button === 0 && this.options.enableDrag) {
            e.preventDefault();
            e.stopPropagation();
            
            this.isMouseDragging = true;
            this.mouseDragStart = {
                y: e.clientY,
                scroll: this.targetScroll,
                time: Date.now()
            };
            this.lastDragPosition = e.clientY;
            
            this.html.classList.add('hm-zm-dragging');
            this.body.style.cursor = 'grabbing';
            this.body.style.userSelect = 'none';
            
            this.isScrolling = true;
        }
    }
    
    onMouseMove(e) {
        // Middle mouse drag
        if (this.isMiddleMouseDragging && this.middleMouseStart) {
            e.preventDefault();
            
            const deltaY = (this.middleMouseStart.y - e.clientY) * this.options.middleMouseMultiplier;
            this.targetScroll = this.middleMouseStart.scroll + deltaY;
            
            if (!this.options.infinite) {
                this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
            }
            
            this.isScrolling = true;
            return;
        }
        
        // Left mouse drag
        if (this.isMouseDragging && this.mouseDragStart) {
            e.preventDefault();
            
            const deltaY = (this.lastDragPosition - e.clientY) * this.options.dragMultiplier;
            this.targetScroll += deltaY;
            
            if (this.lastDragPosition !== null) {
                this.dragVelocity = (this.lastDragPosition - e.clientY) * 10;
            }
            this.lastDragPosition = e.clientY;
            
            if (!this.options.infinite) {
                this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
            }
            
            this.isScrolling = true;
            
            this.currentScroll = this.targetScroll;
            this.updateNativeScroll();
        }
    }
    
    onMouseUp(e) {
        // Middle mouse
        if (this.isMiddleMouseDragging && e.button === 1) {
            this.isMiddleMouseDragging = false;
            this.middleMouseStart = null;
            
            this.body.style.cursor = '';
            this.body.style.userSelect = '';
            
            this.targetScroll += this.dragVelocity;
            this.isScrolling = true;
            return;
        }
        
        // Left mouse
        if (this.isMouseDragging && e.button === 0) {
            this.isMouseDragging = false;
            this.mouseDragStart = null;
            
            this.html.classList.remove('hm-zm-dragging');
            this.body.style.cursor = '';
            this.body.style.userSelect = '';
            
            this.targetScroll += this.dragVelocity * 2;
            this.dragVelocity = 0;
            this.lastDragPosition = null;
            
            this.isScrolling = true;
        }
    }
    
    onClick(e) {
        if (!this.options.enableClickScroll) return;
        
        // ⚠️ إذا كان هناك تفاعل مع الـ scrollbar، اتركه
        if (this.isScrollbarInteraction) {
            this.isScrollbarInteraction = false;
            return;
        }
        
        // إذا كان نقر عادي (ليس سحب)
        const clickDuration = Date.now() - this.clickStartTime;
        const clickDistance = Math.abs(e.clientY - this.clickStartY);
        
        // النقر يكون إذا: المدة أقل من 200ms والمسافة أقل من 5px
        if (clickDuration < 200 && clickDistance < 5 && this.isClicking) {
            e.preventDefault();
            e.stopPropagation();
            
            // تحديد اتجاه التمرير بناءً على موقع النقر
            const viewportHeight = this.dimensions.height;
            const clickY = e.clientY;
            
            let scrollAmount = this.options.clickScrollAmount;
            
            // إذا النقر في النصف العلوي من الشاشة، ارفع لأعلى
            if (clickY < viewportHeight / 2) {
                this.targetScroll -= scrollAmount;
                this.showScrollIndicator('up');
                console.log('⬆️ Click scroll UP');
            } 
            // إذا النقر في النصف السفلي من الشاشة، انزل لأسفل
            else {
                this.targetScroll += scrollAmount;
                this.showScrollIndicator('down');
                console.log('⬇️ Click scroll DOWN');
            }
            
            // التأكد من حدود التمرير
            if (!this.options.infinite) {
                this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
            }
            
            this.isScrolling = true;
            this.html.classList.add('hm-zm-click-scrolling');
            
            // إزالة الـ class بعد فترة
            setTimeout(() => {
                this.html.classList.remove('hm-zm-click-scrolling');
            }, 300);
        }
        
        this.isClicking = false;
    }
    
    onContextMenu(e) {
        if (this.isMouseDragging || this.isMiddleMouseDragging || this.isClicking) {
            return false;
        }
    }
    
    onTouchStart(e) {
        if (e.touches.length === 1) {
            this.touchStart = {
                y: e.touches[0].clientY,
                scroll: this.targetScroll,
                time: Date.now()
            };
            this.lastDragPosition = e.touches[0].clientY;
            this.dragVelocity = 0;
        }
    }
    
    onTouchMove(e) {
        if (!this.touchStart || e.touches.length !== 1) return;
        
        e.preventDefault();
        
        const touchY = e.touches[0].clientY;
        const deltaY = (this.touchStart.y - touchY) * this.options.touchMultiplier;
        
        if (this.lastDragPosition !== null) {
            this.dragVelocity = (this.lastDragPosition - touchY) * 15;
        }
        this.lastDragPosition = touchY;
        
        this.targetScroll = this.touchStart.scroll + deltaY;
        
        if (!this.options.infinite) {
            this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
        }
        
        this.isScrolling = true;
        
        this.currentScroll = this.targetScroll;
        this.updateNativeScroll();
    }
    
    onTouchEnd() {
        if (this.dragVelocity !== 0) {
            this.targetScroll += this.dragVelocity * 3;
            this.isScrolling = true;
        }
        
        this.touchStart = null;
        this.lastDragPosition = null;
        this.dragVelocity = 0;
    }
    
    onKeyDown(e) {
        const keyActions = {
            'ArrowUp': -this.options.clickScrollAmount,
            'ArrowDown': this.options.clickScrollAmount,
            'PageUp': -this.dimensions.height * 0.9,
            'PageDown': this.dimensions.height * 0.9,
            'Home': -this.limit,
            'End': this.limit,
            'Space': e.shiftKey ? -this.dimensions.height * 0.9 : this.dimensions.height * 0.9
        };
        
        if (keyActions[e.key]) {
            e.preventDefault();
            this.targetScroll += keyActions[e.key];
            
            if (!this.options.infinite) {
                this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
            }
            
            this.isScrolling = true;
            
            // إظهار المؤشر للأسهم
            if (e.key === 'ArrowUp') this.showScrollIndicator('up');
            if (e.key === 'ArrowDown') this.showScrollIndicator('down');
        }
    }
    
    raf(time) {
        const deltaTime = time - this.lastTime || 16;
        this.lastTime = time;
        
        const frameLerp = 1 - Math.pow(1 - this.options.lerp, deltaTime / 16);
        
        // ⚠️ إذا كان هناك تفاعل مع الـ scrollbar، لا نطبق smooth scroll
        if (this.isScrollbarInteraction) {
            // فقط نحدث القيم من الـ native scroll
            const nativeScroll = window.pageYOffset || document.documentElement.scrollTop;
            this.targetScroll = nativeScroll;
            this.currentScroll = nativeScroll;
        } 
        // Smooth scroll - إلا إذا كان سحب باليد أو تفاعل scrollbar
        else if (this.options.smooth && !this.isMiddleMouseDragging && !this.isMouseDragging && !this.touchStart) {
            let diff = this.targetScroll - this.currentScroll;
            
            if (Math.abs(diff) < 0.1) {
                this.currentScroll = this.targetScroll;
            } else {
                this.currentScroll += diff * frameLerp;
            }
        } else {
            this.currentScroll = this.targetScroll;
        }
        
        // Calculate velocity
        this.velocity = (this.currentScroll - this.lastScroll) / (deltaTime / 1000);
        this.direction = Math.sign(this.velocity);
        this.lastScroll = this.currentScroll;
        
        // تحديث الـ scroll الحقيقي (ما عدا إذا كان scrollbar interaction)
        if (!this.isScrollbarInteraction) {
            this.updateNativeScroll();
        }
        
        // Update GSAP ScrollTrigger
        if (!this.isScrolling && window.ScrollTrigger && !this.isScrollbarInteraction) {
            window.ScrollTrigger.update();
        }
        
        // إضافة momentum decay للسحب
        if ((this.isMouseDragging || this.touchStart) && Math.abs(this.dragVelocity) > 0.1) {
            this.dragVelocity *= 0.9;
            if (Math.abs(this.dragVelocity) < 0.1) {
                this.dragVelocity = 0;
            }
        }
        
        // Reset scrolling flag
        if (Math.abs(this.targetScroll - this.currentScroll) < 0.5 && !this.isScrollbarInteraction) {
            this.isScrolling = false;
        }
        
        this.rafId = requestAnimationFrame(this.raf);
    }
    
    updateNativeScroll() {
        const currentNativeScroll = window.pageYOffset || document.documentElement.scrollTop;
        if (Math.abs(currentNativeScroll - this.currentScroll) > 0.5) {
            this.isUsingOriginalScroll = true;
            
            if (window.ScrollTrigger) {
                window.ScrollTrigger.isUpdating = true;
            }
            
            this.originalScrollTo.call(window, {
                top: this.currentScroll,
                behavior: 'instant'
            });
            
            requestAnimationFrame(() => {
                this.isUsingOriginalScroll = false;
                if (window.ScrollTrigger) {
                    window.ScrollTrigger.isUpdating = false;
                }
            });
        }
    }
    
    // دالة التمرير بالنقر البرمجي
    clickScroll(direction) {
        const amount = this.options.clickScrollAmount;
        
        if (direction === 'up') {
            this.targetScroll -= amount;
            this.showScrollIndicator('up');
        } else if (direction === 'down') {
            this.targetScroll += amount;
            this.showScrollIndicator('down');
        }
        
        if (!this.options.infinite) {
            this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
        }
        
        this.isScrolling = true;
        return this;
    }
    
    dragBy(deltaY) {
        this.targetScroll += deltaY * this.options.dragMultiplier;
        
        if (!this.options.infinite) {
            this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
        }
        
        this.isScrolling = true;
        return this;
    }
    
    scrollTo(target, options = {}) {
        const { offset = 0, immediate = false, behavior = 'smooth' } = options;
        
        let targetPosition = 0;
        
        if (typeof target === 'number') {
            targetPosition = target;
        } else if (typeof target === 'string') {
            const element = document.querySelector(target);
            if (element) {
                const rect = element.getBoundingClientRect();
                targetPosition = this.currentScroll + rect.top + offset;
            }
        } else if (target instanceof HTMLElement) {
            const rect = target.getBoundingClientRect();
            targetPosition = this.currentScroll + rect.top + offset;
        }
        
        targetPosition = Math.max(0, Math.min(targetPosition, this.limit));
        
        if (immediate || behavior === 'instant') {
            this.targetScroll = this.currentScroll = targetPosition;
            this.isUsingOriginalScroll = true;
            this.originalScrollTo.call(window, 0, targetPosition);
            setTimeout(() => {
                this.isUsingOriginalScroll = false;
            }, 100);
        } else {
            this.targetScroll = targetPosition;
            this.isScrolling = true;
        }
        
        return this;
    }
    
    updateSettings(lerp, wheelMultiplier, dragMultiplier, clickScrollAmount, enableNativeScrollbar) {
        if (lerp !== undefined) this.options.lerp = lerp;
        if (wheelMultiplier !== undefined) this.options.wheelMultiplier = wheelMultiplier;
        if (dragMultiplier !== undefined) this.options.dragMultiplier = dragMultiplier;
        if (clickScrollAmount !== undefined) this.options.clickScrollAmount = clickScrollAmount;
        if (enableNativeScrollbar !== undefined) this.options.enableNativeScrollbar = enableNativeScrollbar;
    }
    
    start() {
        if (!this.rafId) {
            this.rafId = requestAnimationFrame(this.raf);
        }
    }
    
    stop() {
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }
    
    update() {
        this.calculateDimensions();
        if (window.ScrollTrigger) {
            ScrollTrigger.update();
        }
    }
    
    destroy() {
        this.stop();
        
        this.html.classList.remove('hm-zm-natural', 'hm-zm-dragging', 'hm-zm-click-scrolling');
        
        this.html.style.scrollBehavior = '';
        this.html.style.overflowY = '';
        this.body.style.overflowY = '';
        this.body.style.cursor = '';
        this.body.style.userSelect = '';
        
        if (this.originalScrollTo) {
            window.scrollTo = this.originalScrollTo;
        }
        if (this.originalScroll) {
            window.scroll = this.originalScroll;
        }
        
        const events = [
            ['wheel', this.onWheel],
            ['mousedown', this.onMouseDown],
            ['mousemove', this.onMouseMove],
            ['mouseup', this.onMouseUp],
            ['click', this.onClick],
            ['contextmenu', this.onContextMenu],
            ['touchstart', this.onTouchStart],
            ['touchmove', this.onTouchMove],
            ['touchend', this.onTouchEnd],
            ['resize', this.onResize],
            ['keydown', this.onKeyDown],
            ['scroll', this.onNativeScroll]
        ];
        
        events.forEach(([event, handler]) => {
            window.removeEventListener(event, handler);
            document.removeEventListener(event, handler);
        });
        
        if (this.scrollIndicator) {
            this.scrollIndicator.remove();
        }
        
        if (this.originalScrollTo) {
            this.originalScrollTo.call(window, 0, this.currentScroll);
        }
        
        console.log('✅ HM_ZM: Destroyed - Native scroll restored');
    }
    
    // Getters
    get scroll() {
        return this.currentScroll;
    }
    
    get progress() {
        return this.limit > 0 ? this.currentScroll / this.limit : 0;
    }
    
    get isLocked() {
        return this.limit <= 0;
    }
    
    get isDragging() {
        return this.isMouseDragging || this.isMiddleMouseDragging || this.touchStart;
    }
    
    // ⚠️ NEW: طريقة لتفعيل/تعطيل الـ scrollbar
    toggleNativeScrollbar(enable) {
        this.options.enableNativeScrollbar = enable;
        
        if (enable) {
            this.html.style.overflowY = 'auto';
            this.body.style.overflowY = 'auto';
            window.addEventListener('scroll', this.onNativeScroll, { passive: true });
        } else {
            this.html.style.overflowY = 'hidden';
            this.body.style.overflowY = 'hidden';
            window.removeEventListener('scroll', this.onNativeScroll);
        }
        
        this.onResize();
        console.log(`📊 Native scrollbar ${enable ? 'enabled' : 'disabled'}`);
    }
}
