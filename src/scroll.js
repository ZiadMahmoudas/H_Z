class HM_ZM {
  constructor(options = {}) {
    this.options = {
      lerp: 0.1,
      smooth: true,
      direction: "vertical",
      smoothWheel: true,
      smoothTouch: false,
      ...options,
    };

    this.animationFrame = null;
    this.dimensions = { scrollHeight: 0, height: 0 };
    this.targetScroll = 0;
    this.animatedScroll = 0;
    this.velocity = 0;
    this.direction = 0;

    this.html = document.documentElement;
    this.body = document.body;
    this.wrapper = document.querySelector(".wrapper");
    this.content = document.getElementById("content");
    this.scrollbar = document.getElementById("scrollbar");
    this.scrollbarThumb = document.getElementById("scrollbarThumb");

    this.scrollbarTimeout = null;
    this.isDraggingScrollbar = false;
    this.dragStartY = 0;
    this.dragStartScroll = 0;

    this.onWheel = this.onWheel.bind(this);
    this.onTouchStart = this.onTouchStart.bind(this);
    this.onTouchMove = this.onTouchMove.bind(this);
    this.onTouchEnd = this.onTouchEnd.bind(this);
    this.onScrollbarMouseDown = this.onScrollbarMouseDown.bind(this);
    this.onScrollbarMouseMove = this.onScrollbarMouseMove.bind(this);
    this.onScrollbarMouseUp = this.onScrollbarMouseUp.bind(this);
    this.onScrollbarClick = this.onScrollbarClick.bind(this);
    this.raf = this.raf.bind(this);
    this.onResize = this.onResize.bind(this);

    this.init();
  }

  init() {
    this.html.classList.add("hm_zm");

    if (this.options.smooth) {
      this.html.classList.add("hm_zm-smooth");
    }

    this.onResize();
    this.bindEvents();
    this.raf(Date.now());

    console.log("✅ HM_ZM Initialized");
  }

  bindEvents() {
    window.addEventListener("resize", this.onResize, { passive: true });

    if (this.options.smoothWheel) {
      window.addEventListener("wheel", this.onWheel, { passive: false });
    }

    if (this.options.smoothTouch) {
      window.addEventListener("touchstart", this.onTouchStart, {
        passive: false,
      });
      window.addEventListener("touchmove", this.onTouchMove, {
        passive: false,
      });
      window.addEventListener("touchend", this.onTouchEnd, { passive: true });
    }

    // Scrollbar drag events
    this.scrollbarThumb.addEventListener(
      "mousedown",
      this.onScrollbarMouseDown
    );
    this.scrollbar.addEventListener("click", this.onScrollbarClick);
    document.addEventListener("mousemove", this.onScrollbarMouseMove);
    document.addEventListener("mouseup", this.onScrollbarMouseUp);
  }

  onResize() {
    this.dimensions = {
      height: window.innerHeight,
      scrollHeight: this.content.scrollHeight,
    };

    this.limit = this.dimensions.scrollHeight - this.dimensions.height;
    this.updateScrollbar();
  }

  onWheel(e) {
    e.preventDefault();

    // الاتجاه الطبيعي: لما تنزل بالعجلة ينزل المحتوى
    const delta = e.deltaY;

    this.targetScroll += delta;
    this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));

    this.showScrollbar();
  }

  onTouchStart(e) {
    this.touchStart = {
      y: e.touches[0].clientY,
      scroll: this.targetScroll,
    };
  }

  onTouchMove(e) {
    if (!this.touchStart) return;

    const touchY = e.touches[0].clientY;
    const delta = this.touchStart.y - touchY;

    this.targetScroll = this.touchStart.scroll + delta;
    this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
  }

  onTouchEnd() {
    this.touchStart = null;
  }

  onScrollbarMouseDown(e) {
    e.preventDefault();
    e.stopPropagation();

    this.isDraggingScrollbar = true;
    this.dragStartY = e.clientY;
    this.dragStartScroll = this.targetScroll;

    this.scrollbarThumb.style.cursor = "grabbing";
    this.showScrollbar();
  }

  onScrollbarMouseMove(e) {
    if (!this.isDraggingScrollbar) return;

    const deltaY = e.clientY - this.dragStartY;
    const scrollbarHeight = this.scrollbar.offsetHeight;
    const thumbHeight = this.scrollbarThumb.offsetHeight;
    const maxThumbPosition = scrollbarHeight - thumbHeight;

    // Convert mouse movement to scroll amount
    const scrollRatio = this.limit / maxThumbPosition;
    const scrollDelta = deltaY * scrollRatio;

    this.targetScroll = this.dragStartScroll + scrollDelta;
    this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
  }

  onScrollbarMouseUp() {
    if (this.isDraggingScrollbar) {
      this.isDraggingScrollbar = false;
      this.scrollbarThumb.style.cursor = "grab";
    }
  }

  onScrollbarClick(e) {
    if (e.target === this.scrollbarThumb) return;

    const scrollbarRect = this.scrollbar.getBoundingClientRect();
    const clickY = e.clientY - scrollbarRect.top;
    const scrollbarHeight = this.scrollbar.offsetHeight;

    const clickProgress = clickY / scrollbarHeight;
    this.targetScroll = clickProgress * this.limit;
    this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));

    this.showScrollbar();
  }

  raf(time) {
    if (!this.lastTime) this.lastTime = time;
    const deltaTime = time - this.lastTime;
    this.lastTime = time;

    if (this.options.smooth) {
      this.animatedScroll +=
        (this.targetScroll - this.animatedScroll) * this.options.lerp;
    } else {
      this.animatedScroll = this.targetScroll;
    }

    // حساب الـ velocity والـ direction
    this.velocity =
      this.animatedScroll - (this.lastScroll || this.animatedScroll);
    this.direction = Math.sign(this.velocity);
    this.lastScroll = this.animatedScroll;

    // تطبيق الـ transform
    this.content.style.transform = `translate3d(0, ${-this
      .animatedScroll}px, 0)`;

    // Update scrollbar position
    this.updateScrollbarPosition();

    // Check if stopped and not dragging
    const diff = Math.abs(this.targetScroll - this.animatedScroll);
    if (diff < 0.1 && !this.isDraggingScrollbar) {
      this.autoHideScrollbar();
    }

    this.animationFrame = requestAnimationFrame(this.raf);
  }

  updateScrollbar() {
    if (!this.scrollbar || !this.scrollbarThumb) return;

    const ratio = this.dimensions.height / this.dimensions.scrollHeight;
    const thumbHeight = Math.max(40, this.dimensions.height * ratio);

    this.scrollbarThumb.style.height = `${thumbHeight}px`;
  }

  updateScrollbarPosition() {
    if (!this.scrollbarThumb) return;

    const progress = this.limit > 0 ? this.animatedScroll / this.limit : 0;
    const maxThumbPosition =
      this.dimensions.height - this.scrollbarThumb.offsetHeight;
    const thumbPosition = progress * maxThumbPosition;

    this.scrollbarThumb.style.transform = `translateY(${thumbPosition}px)`;
  }

  showScrollbar() {
    this.scrollbar.classList.add("show");
    clearTimeout(this.scrollbarTimeout);
  }

  autoHideScrollbar() {
    clearTimeout(this.scrollbarTimeout);
    this.scrollbarTimeout = setTimeout(() => {
      if (!this.isDraggingScrollbar) {
        this.hideScrollbar();
      }
    }, 1500);
  }

  hideScrollbar() {
    this.scrollbar.classList.remove("show");
  }

  scrollTo(target, options = {}) {
    let targetPosition = 0;

    if (typeof target === "number") {
      targetPosition = target;
    } else if (typeof target === "string") {
      const element = document.querySelector(target);
      if (element) {
        targetPosition = element.offsetTop;
      }
    }

    if (options.immediate) {
      this.targetScroll = this.animatedScroll = targetPosition;
    } else {
      this.targetScroll = targetPosition;
    }

    this.targetScroll = Math.max(0, Math.min(this.targetScroll, this.limit));
    this.showScrollbar();
  }

  start() {
    if (!this.animationFrame) {
      this.animationFrame = requestAnimationFrame(this.raf);
    }
  }

  stop() {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  destroy() {
    this.stop();
    this.html.classList.remove("hm_zm", "hm_zm-smooth", "hm_zm-scrolling");

    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("wheel", this.onWheel);
    window.removeEventListener("touchstart", this.onTouchStart);
    window.removeEventListener("touchmove", this.onTouchMove);
    window.removeEventListener("touchend", this.onTouchEnd);

    this.scrollbarThumb.removeEventListener(
      "mousedown",
      this.onScrollbarMouseDown
    );
    this.scrollbar.removeEventListener("click", this.onScrollbarClick);
    document.removeEventListener("mousemove", this.onScrollbarMouseMove);
    document.removeEventListener("mouseup", this.onScrollbarMouseUp);
  }

  get scroll() {
    return this.animatedScroll;
  }

  get progress() {
    return this.limit > 0 ? this.animatedScroll / this.limit : 0;
  }
}
