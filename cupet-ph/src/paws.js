(function(){
    // Create a few decorative paw elements positioned randomly across the viewport
    // while avoiding the navbar and footer. Configurable count and size.
    function createPawSVG(color){
        // simple paw svg path, color should be URL-encoded when used as data URI
        const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>"+
            "<path fill='"+color+"' d='M12 13c-2 0-4 1-4 3 0 1.5 2 3 4 3s4-1.5 4-3c0-2-2-3-4-3zM7 6c0 1.104-.895 2-2 2S3 7.104 3 6 3.895 4 5 4s2 .896 2 2zm10 0c0 1.104-.895 2-2 2s-2-.896-2-2 .895-2 2-2 2 .896 2 2zm-6-2c0 1.104-.895 2-2 2s-2-.896-2-2 .895-2 2-2 2 .896 2 2z'/>"+
            "</svg>";
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }

    function getAvoidRects(){
        const rects = [];
        const nav = document.querySelector('.navbar');
        if (nav) rects.push(nav.getBoundingClientRect());
        const footer = document.querySelector('.footer');
        if (footer) rects.push(footer.getBoundingClientRect());
        return rects;
    }

    function intersectsAvoid(x,y,w,h,avoidRects){
        for(const r of avoidRects){
            // convert r (viewport-based) to absolute positions: left/top already in viewport coords
            // We'll approximate by checking overlap
            if (x + w < r.left || x > r.right || y + h < r.top || y > r.bottom) continue;
            return true;
        }
        return false;
    }

    function placePaws(opts){
        const count = opts.count || 18;
        const minSize = opts.minSize || 36;
        const maxSize = opts.maxSize || 100;
        const color = opts.color || '#ff6b6b';
        const avoidRects = getAvoidRects();
        const body = document.body;
        const docW = Math.max(document.documentElement.clientWidth, window.innerWidth || 0);
        const docH = Math.max(document.documentElement.clientHeight, window.innerHeight || 0);
        for(let i=0;i<count;i++){
            const el = document.createElement('div');
            el.className = 'paw-deco';
            const size = Math.floor(Math.random()*(maxSize-minSize))+minSize;
            el.style.width = size+'px';
            el.style.height = size+'px';
            // attempt to find a position not overlapping nav/footer
            let attempts = 0;
            let x,y;
            do{
                x = Math.floor(Math.random()*(docW - size));
                y = Math.floor(Math.random()*(docH - size));
                attempts++;
            } while(intersectsAvoid(x,y,size,size,avoidRects) && attempts < 20);
            // if we couldn't find a non-intersecting spot after attempts, just place it
            el.style.left = x + 'px';
            el.style.top = y + 'px';
            // rotation and opacity variation
            const rot = Math.floor(Math.random()*360);
            el.style.transform = 'rotate('+rot+'deg)';
            // color variants: slightly desaturate / mix with white using opacity on fill
            const svgData = createPawSVG(color);
            el.style.backgroundImage = 'url("'+svgData+'")';
            // slight variation in opacity
            el.style.opacity = (0.03 + Math.random()*0.08).toFixed(2);
            body.appendChild(el);
        }
    }

    document.addEventListener('DOMContentLoaded', function(){
        // Remove any existing paw-deco elements (in case of HMR or re-run)
        document.querySelectorAll('.paw-deco').forEach(n=>n.remove());
        // choose a color that matches --primary-color if available
        const cs = getComputedStyle(document.documentElement);
        const primary = cs.getPropertyValue('--primary-color') || '#ff6b6b';
        placePaws({ count: 16, minSize: 40, maxSize: 96, color: primary.trim() });
    });
})();
