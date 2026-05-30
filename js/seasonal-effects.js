/**
 * Сезонные эффекты на Canvas - СНЕГОПАД
 */

(function() {
    'use strict';
    
    let canvas, ctx;
    let particles = [];
    let animationId;
    let currentMonth = new Date().getMonth(); 
    
    const palettes = {
        spring: ['#a5b4fc', '#818cf8', '#93c5fd', '#bae6fd', '#ffffff', '#fcd34d'],
        summer: ['#ff6b6b', '#feca57', '#48dbfb', '#ff9ff3', '#f368e0'], 
        autumn: ['#ef4444', '#f97316', '#eab308', '#a16207', '#78350f', '#dc2626'],
        winter: ['#ffffff', '#e0f2fe', '#bae6fd'] // Для зимы цвета не так важны, т.к. используем эмодзи с обводкой
    };
    
    function getSeasonConfig() {
        if (currentMonth >= 2 && currentMonth <= 4) {
            return { name: 'spring', count: window.innerWidth < 768 ? 20 : 40, colors: palettes.spring, types: ['daisy', 'tulip', 'leaf'] };
        } else if (currentMonth >= 5 && currentMonth <= 7) {
            return { name: 'summer', count: window.innerWidth < 768 ? 15 : 30, colors: palettes.summer, types: ['umbrella_mini', 'sun_spin', 'glasses_mini'] };
        } else if (currentMonth >= 8 && currentMonth <= 10) {
            return { name: 'autumn', count: window.innerWidth < 768 ? 25 : 50, colors: palettes.autumn, types: ['emoji_autumn'] };
        } else {
            // ЗИМА: Только снежинки разных форм
            return { 
                name: 'winter', 
                count: window.innerWidth < 768 ? 40 : 80, // Много снега
                colors: palettes.winter, 
                types: ['snowflake_emoji'] 
            };
        }
    }
    
    function init() {
        canvas = document.getElementById('seasonalCanvas');
        if (!canvas) return;
        
        ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        resize();
        window.addEventListener('resize', () => {
            resize();
            createParticles();
        });
        
        createParticles();
        animate();
    }
    
    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    
    function createParticles() {
        const config = getSeasonConfig();
        particles = [];
        
        // Только снежинки разных начертаний
        const snowEmojis = ['❄️', '❅', '❆']; 
        
        for (let i = 0; i < config.count; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 20 + 15, 
                
                speedY: Math.random() * 0.5 + 0.2, 
                
                swayAmp: Math.random() * 20 + 10,
                swayFreq: Math.random() * 0.02 + 0.01,
                swayOffset: Math.random() * Math.PI * 2,
                
                rotation: Math.random() * 360,
                rotationSpeed: (Math.random() - 0.5) * 0.3,
                
                opacity: Math.random() * 0.4 + 0.6,
                // Выбираем случайный цвет из зимней палитры для разнообразия (белый, голубой, серебристый)
                color: config.colors[Math.floor(Math.random() * config.colors.length)], 
                type: config.types[0],
                emoji: snowEmojis[Math.floor(Math.random() * snowEmojis.length)]
            });
        }
    }
    
    function update(time) {
        particles.forEach(p => {
            p.y += p.speedY;
            
            // Плавное горизонтальное движение
            p.x += 0;
            
            // Медленное вращение
            p.rotation += p.rotationSpeed; 
            
            if (p.y > canvas.height + 50) {
                p.y = -50;
                p.x = Math.random() * canvas.width;
                p.swayOffset = Math.random() * Math.PI * 2;
            }
        });
    }
    
    // --- ФИГУРЫ ВЕСНЫ ---
    function drawDaisy(ctx, size, color) {
        ctx.fillStyle = '#fcd34d';
        ctx.beginPath(); ctx.arc(0, 0, size * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = (color === '#fcd34d' || color === '#ffffff') ? '#ffffff' : color;
        for (let i = 0; i < 8; i++) {
            ctx.save(); ctx.rotate((i * 45 * Math.PI) / 180);
            ctx.beginPath(); ctx.ellipse(0, -size * 0.6, size * 0.2, size * 0.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
    }
    
    function drawTulip(ctx, size, color) {
        ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = size / 5;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, size * 1.2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-size * 0.4, 0);
        ctx.bezierCurveTo(-size * 0.5, -size * 0.8, size * 0.5, -size * 0.8, size * 0.4, 0);
        ctx.bezierCurveTo(size * 0.2, size * 0.2, -size * 0.2, size * 0.2, -size * 0.4, 0);
        ctx.fill();
    }
    
    function drawLeaf(ctx, size, color) {
        ctx.fillStyle = color; ctx.beginPath();
        ctx.moveTo(0, -size * 0.3);
        ctx.bezierCurveTo(size * 0.5, -size * 0.8, size * 0.8, 0, 0, size * 0.8);
        ctx.bezierCurveTo(-size * 0.8, 0, -size * 0.5, -size * 0.8, 0, -size * 0.3);
        ctx.fill();
    }
    
    // --- ФИГУРЫ ЛЕТА ---
    function drawUmbrellaMini(ctx, size, color) {
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, -size * 0.2, size * 0.8, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = '#777'; ctx.lineWidth = size / 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, -size * 0.2); ctx.lineTo(0, size * 0.8);
        ctx.quadraticCurveTo(0, size * 1.0, size * 0.2, size * 1.0); ctx.stroke();
    }
    
    function drawSunSpin(ctx, size, color, time) {
        ctx.save();
        ctx.strokeStyle = color; ctx.globalAlpha = 0.4; ctx.lineWidth = size / 8;
        ctx.rotate(time * 0.0002);
        for (let i = 0; i < 8; i++) {
            ctx.save(); ctx.rotate((i * 45 * Math.PI) / 180);
            ctx.beginPath(); ctx.moveTo(0, -size * 0.8); ctx.lineTo(0, -size * 1.3); ctx.stroke();
            ctx.restore();
        }
        ctx.globalAlpha = 0.7; ctx.lineWidth = size / 6; ctx.rotate(-time * 0.0002);
        for (let i = 0; i < 8; i++) {
            ctx.save(); ctx.rotate((i * 45 * Math.PI) / 180 + (Math.PI/8));
            ctx.beginPath(); ctx.moveTo(0, -size * 0.6); ctx.lineTo(0, -size * 0.9); ctx.stroke();
            ctx.restore();
        }
        ctx.globalAlpha = 0.9;
        let grad = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 0.5);
        grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, color);
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }
    
    function drawGlassesMini(ctx, size, color) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)'; ctx.strokeStyle = color; ctx.lineWidth = size / 8;
        ctx.beginPath(); ctx.roundRect(-size * 0.8, -size * 0.3, size * 0.6, size * 0.5, size * 0.15); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(size * 0.2, -size * 0.3, size * 0.6, size * 0.5, size * 0.15); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-size * 0.2, -size * 0.05); ctx.lineTo(size * 0.2, -size * 0.05); ctx.stroke();
    }
    
    // --- ОСЕННИЕ ЭМОДЗИ ---
    function drawAutumnEmoji(ctx, size, emoji) {
        ctx.font = `${size}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emoji, 0, 0);
    }

    // --- НОВАЯ ФУНКЦИЯ ДЛЯ СНЕЖИНОК (С БЕЛОЙ ОБВОДКОЙ) ---
    function drawSnowflakeEmoji(ctx, size, color, emoji) {
        ctx.font = `${size}px "Segoe UI Symbol", "Apple Color Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // 1. Устанавливаем цвет ЗАЛИВКИ (чтобы не были черными внутри)
        ctx.fillStyle = color;
        
        // 2. Добавляем белое свечение/обводку для контраста на любом фоне
        ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
        ctx.shadowBlur = 5;
        
        // 3. Рисуем сам символ
        ctx.fillText(emoji, 0, 0);
        
        // 4. (Опционально) Делаем тонкую обводку тем же цветом, чтобы усилить эффект
        ctx.lineWidth = size / 10;
        ctx.strokeStyle = color;
        ctx.strokeText(emoji, 0, 0);
        
        // Сбрасываем эффекты
        ctx.shadowBlur = 0;
    }
    
    function drawShape(ctx, type, size, color, time, emoji) {
        switch(type) {
            case 'daisy': drawDaisy(ctx, size, color); break;
            case 'tulip': drawTulip(ctx, size, color); break;
            case 'leaf': drawLeaf(ctx, size, color); break;
            case 'umbrella_mini': drawUmbrellaMini(ctx, size, color); break;
            case 'sun_spin': drawSunSpin(ctx, size, color, time); break;
            case 'glasses_mini': drawGlassesMini(ctx, size, color); break;
            case 'emoji_autumn': drawAutumnEmoji(ctx, size, emoji); break;
            case 'snowflake_emoji': drawSnowflakeEmoji(ctx, size, color, emoji); break; // Передаем color!
            default: drawLeaf(ctx, size, color);
        }
    }
    
    function draw(time) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.globalAlpha = p.opacity;
            drawShape(ctx, p.type, p.size, p.color, time, p.emoji);
            ctx.restore();
        });
    }
    
    function animate(time) {
        update(time);
        draw(time);
        animationId = requestAnimationFrame(animate);
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();