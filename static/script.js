// ---------- 2D Canvas (динамический масштаб, мебель в метрах, поворот, высота) ----------
const canvas2d = document.getElementById('roomCanvas');
const ctx = canvas2d.getContext('2d');
const CANVAS_W = 600, CANVAS_H = 450;
canvas2d.width = CANVAS_W; canvas2d.height = CANVAS_H;

let furniture = [];
let selectedObj = null;
let dragOffsetX = 0, dragOffsetY = 0;
let isDragging = false;

// DOM элементы
const wallColorSelect = document.getElementById('wallColor');
const floorColorSelect = document.getElementById('floorColor');
const ceilingColorSelect = document.getElementById('ceilingColor');
const lengthInput = document.getElementById('length');
const widthInput = document.getElementById('width');
const heightInput = document.getElementById('height');
const roomTypeSelect = document.getElementById('roomType');
const floorTypeSelect = document.getElementById('floorType');
const ceilingTypeSelect = document.getElementById('ceilingType');
const lightingSelect = document.getElementById('lighting');

let roomLengthM = 5, roomWidthM = 4, roomHeightM = 2.5;
function updateRoomDimensions() {
    roomLengthM = parseFloat(lengthInput.value) || 5;
    roomWidthM = parseFloat(widthInput.value) || 4;
    roomHeightM = parseFloat(heightInput.value) || 2.5;
    draw2D();
}
lengthInput.addEventListener('input', updateRoomDimensions);
widthInput.addEventListener('input', updateRoomDimensions);

let currentScaleX = CANVAS_W / roomLengthM;
let currentScaleY = CANVAS_H / roomWidthM;
function updateScales() {
    currentScaleX = CANVAS_W / roomLengthM;
    currentScaleY = CANVAS_H / roomWidthM;
}

const allFurniture = {
    bed: { name: "Кровать", icon: "🛏️", w: 0.8, h: 1.6, height: 0.5 },
    sofa: { name: "Диван", icon: "🛋️", w: 0.9, h: 1.8, height: 0.8 },
    armchair: { name: "Кресло", icon: "🪑", w: 0.7, h: 0.7, height: 0.9 },
    table: { name: "Стол", icon: "🍽️", w: 0.8, h: 1.2, height: 0.75 },
    chair: { name: "Стул", icon: "🪑", w: 0.5, h: 0.5, height: 0.9 },
    wardrobe: { name: "Шкаф", icon: "🚪", w: 0.8, h: 1.0, height: 2.0 },
    nightstand: { name: "Тумбочка", icon: "🗄️", w: 0.5, h: 0.5, height: 0.6 },
    dresser: { name: "Комод", icon: "🗄️", w: 0.8, h: 0.6, height: 0.9 },
    bookshelf: { name: "Стеллаж", icon: "📚", w: 0.8, h: 0.4, height: 1.8 },
    desk: { name: "Письменный стол", icon: "📝", w: 1.0, h: 0.6, height: 0.75 },
    fridge: { name: "Холодильник", icon: "🧊", w: 0.7, h: 0.7, height: 1.8 },
    stove: { name: "Плита", icon: "🔥", w: 0.6, h: 0.6, height: 0.85 },
    sink: { name: "Мойка", icon: "🚰", w: 0.6, h: 0.5, height: 0.9 },
    dishwasher: { name: "Посудомойка", icon: "🧼", w: 0.6, h: 0.6, height: 0.85 },
    bathtub: { name: "Ванна", icon: "🛁", w: 0.8, h: 1.5, height: 0.6 },
    toilet: { name: "Унитаз", icon: "🚽", w: 0.5, h: 0.5, height: 0.7 },
    washbasin: { name: "Раковина", icon: "🚰", w: 0.5, h: 0.4, height: 0.8 },
    bidet: { name: "Биде", icon: "💧", w: 0.4, h: 0.4, height: 0.4 },
    washer: { name: "Стиральная машина", icon: "🧺", w: 0.6, h: 0.6, height: 0.85 },
    shelf: { name: "Полка", icon: "📚", w: 0.6, h: 0.2, height: 0.3 },
    mirror: { name: "Зеркало", icon: "🪞", w: 0.4, h: 0.4, height: 0.05 },
    towel_rack: { name: "Полотенцесушитель", icon: "🧣", w: 0.4, h: 0.2, height: 0.1 },
    shoerack: { name: "Обувница", icon: "👟", w: 0.6, h: 0.3, height: 0.5 },
    hanger: { name: "Вешалка", icon: "🧥", w: 0.5, h: 0.5, height: 1.5 },
    cabinet: { name: "Шкаф", icon: "🚪", w: 0.8, h: 0.6, height: 1.0 },
};

const furnitureByRoom = {
    bedroom: ["bed", "sofa", "armchair", "table", "chair", "wardrobe", "nightstand", "dresser", "bookshelf", "desk"],
    kitchen: ["table", "chair", "fridge", "stove", "sink", "dishwasher", "shelf"],
    bathroom: ["bathtub", "toilet", "washbasin", "bidet", "washer", "shelf", "mirror", "towel_rack"],
    hallway: ["shoerack", "hanger", "cabinet", "mirror", "chair"],
};

function updateFurniturePalette() {
    const roomType = roomTypeSelect.value;
    const allowedTypes = furnitureByRoom[roomType] || furnitureByRoom.bedroom;
    const container = document.getElementById('furniturePaletteItems');
    if (!container) return;
    container.innerHTML = '';
    allowedTypes.forEach(type => {
        const item = allFurniture[type];
        if (item) {
            const div = document.createElement('div');
            div.className = 'draggable';
            div.setAttribute('data-type', type);
            div.setAttribute('data-w', item.w);
            div.setAttribute('data-h', item.h);
            div.setAttribute('data-height', item.height);
            div.innerHTML = `${item.icon} ${item.name}`;
            div.setAttribute('draggable', 'true');
            div.addEventListener('dragstart', e => {
                e.dataTransfer.setData('text/plain', JSON.stringify({
                    type: type,
                    w: item.w,
                    h: item.h,
                    height: item.height
                }));
                e.dataTransfer.effectAllowed = 'copy';
            });
            container.appendChild(div);
        }
    });
}

function draw2D() {
    updateScales();
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = wallColorSelect.value;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.beginPath();
    ctx.strokeStyle = "#ccc";
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= roomLengthM; x++) {
        const px = x * currentScaleX;
        ctx.moveTo(px, 0); ctx.lineTo(px, CANVAS_H); ctx.stroke();
    }
    for (let y = 0; y <= roomWidthM; y++) {
        const py = y * currentScaleY;
        ctx.moveTo(0, py); ctx.lineTo(CANVAS_W, py); ctx.stroke();
    }
    furniture.forEach(f => {
        const px = f.x * currentScaleX;
        const py = f.y * currentScaleY;
        const pw = f.w * currentScaleX;
        const ph = f.h * currentScaleY;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(f.rotation * Math.PI/180);
        ctx.fillStyle = f.color || "#b0a07c";
        ctx.fillRect(-pw/2, -ph/2, pw, ph);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 12px sans-serif";
        let icon = allFurniture[f.type]?.icon || "📦";
        ctx.fillText(icon, -10, -5);
        ctx.fillStyle = "#222";
        ctx.font = "10px sans-serif";
        ctx.fillText(`${f.w.toFixed(1)}x${f.h.toFixed(1)}x${f.height.toFixed(1)} м`, -20, 15);
        ctx.restore();
        if (selectedObj === f) {
            ctx.strokeStyle = "red";
            ctx.lineWidth = 2;
            ctx.strokeRect(px - pw/2, py - ph/2, pw, ph);
        }
    });
}

canvas2d.addEventListener('dragover', e => e.preventDefault());
canvas2d.addEventListener('drop', e => {
    e.preventDefault();
    const rect = canvas2d.getBoundingClientRect();
    const sx = CANVAS_W / rect.width;
    const sy = CANVAS_H / rect.height;
    let mx = (e.clientX - rect.left) * sx;
    let my = (e.clientY - rect.top) * sy;
    const data = JSON.parse(e.dataTransfer.getData('text/plain'));
    const xM = mx / currentScaleX;
    const yM = my / currentScaleY;
    if (xM - data.w/2 >= 0 && xM + data.w/2 <= roomLengthM && yM - data.h/2 >= 0 && yM + data.h/2 <= roomWidthM) {
        furniture.push({
            type: data.type,
            x: xM,
            y: yM,
            w: data.w,
            h: data.h,
            height: data.height,
            rotation: 0,
            color: "#b0a07c"
        });
    }
    draw2D();
});

function getMousePosM(e) {
    const rect = canvas2d.getBoundingClientRect();
    const sx = CANVAS_W / rect.width;
    const sy = CANVAS_H / rect.height;
    let px = (e.clientX - rect.left) * sx;
    let py = (e.clientY - rect.top) * sy;
    return { x: px / currentScaleX, y: py / currentScaleY };
}
function isWithinBounds(f, x, y) {
    const halfW = f.w/2, halfH = f.h/2;
    return (x - halfW >= 0 && x + halfW <= roomLengthM && y - halfH >= 0 && y + halfH <= roomWidthM);
}
canvas2d.addEventListener('mousedown', e => {
    const { x, y } = getMousePosM(e);
    for (let i = furniture.length-1; i >=0; i--) {
        const f = furniture[i];
        const halfW = f.w/2, halfH = f.h/2;
        if (x >= f.x - halfW && x <= f.x + halfW && y >= f.y - halfH && y <= f.y + halfH) {
            if (e.ctrlKey) {
                furniture.splice(i,1);
                if (selectedObj === f) selectedObj = null;
                draw2D();
                return;
            } else {
                selectedObj = f;
                dragOffsetX = x - f.x;
                dragOffsetY = y - f.y;
                isDragging = true;
                draw2D();
                return;
            }
        }
    }
    selectedObj = null;
    draw2D();
});
window.addEventListener('mousemove', e => {
    if (isDragging && selectedObj) {
        const { x, y } = getMousePosM(e);
        let nx = x - dragOffsetX;
        let ny = y - dragOffsetY;
        if (isWithinBounds(selectedObj, nx, ny)) {
            selectedObj.x = nx;
            selectedObj.y = ny;
            draw2D();
        }
    }
});
window.addEventListener('mouseup', () => { isDragging = false; });
document.getElementById('clearFurnitureBtn').onclick = () => {
    furniture = [];
    selectedObj = null;
    draw2D();
};

function showFurnitureProps(f) {
    const panel = document.getElementById('furniturePropsPanel');
    if (!panel) return;
    panel.style.display = 'block';
    document.getElementById('furnWidthM').value = f.w;
    document.getElementById('furnHeightM').value = f.h;
    document.getElementById('furnHeightMeter').value = f.height;
    document.getElementById('rotateLeftBtn').onclick = () => {
        f.rotation = (f.rotation - 90) % 360;
        if (!isWithinBounds(f, f.x, f.y)) {
            f.rotation = (f.rotation + 90) % 360;
            alert("Поворот невозможен – мебель выходит за границы комнаты");
        } else {
            draw2D();
        }
    };
    document.getElementById('rotateRightBtn').onclick = () => {
        f.rotation = (f.rotation + 90) % 360;
        if (!isWithinBounds(f, f.x, f.y)) {
            f.rotation = (f.rotation - 90) % 360;
            alert("Поворот невозможен – мебель выходит за границы комнаты");
        } else {
            draw2D();
        }
    };
    document.getElementById('applyFurnSizeBtn').onclick = () => {
        let w = parseFloat(document.getElementById('furnWidthM').value);
        let d = parseFloat(document.getElementById('furnHeightM').value);
        let h = parseFloat(document.getElementById('furnHeightMeter').value);
        if (!isNaN(w) && !isNaN(d) && !isNaN(h)) {
            f.w = w;
            f.h = d;
            f.height = h;
            if (!isWithinBounds(f, f.x, f.y)) {
                alert("Новый размер выходит за границы комнаты");
            }
            draw2D();
        }
    };
    document.getElementById('deleteFurnBtn').onclick = () => {
        const idx = furniture.indexOf(f);
        if (idx !== -1) furniture.splice(idx, 1);
        selectedObj = null;
        panel.style.display = 'none';
        draw2D();
    };
}
canvas2d.addEventListener('click', () => {
    if (selectedObj) showFurnitureProps(selectedObj);
    else {
        const panel = document.getElementById('furniturePropsPanel');
        if (panel) panel.style.display = 'none';
    }
});

// ---------- 3D сцена с поддержкой текстур и загрузки ----------
let threeScene, threeCamera, threeRenderer, threeControls;
let lastRoom3d = null;

// Переменные для хранения URL загруженных пользователем текстур
let userWallTexture = null;
let userFloorTexture = null;
let userCeilingTexture = null;

// Функция загрузки своей текстуры на сервер
async function uploadUserTexture(category) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/jpg';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            alert("Файл слишком большой! Максимум 5 МБ.");
            return;
        }
        if (!confirm("Ваша текстура может выглядеть некачественно из-за низкого разрешения или отсутствия бесшовности. Продолжить?")) return;
        const formData = new FormData();
        formData.append('file', file);
        try {
            const res = await fetch(`/upload_texture?category=${category}`, {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (res.ok) {
                if (category === 'wall') userWallTexture = data.url;
                else if (category === 'floor') userFloorTexture = data.url;
                else if (category === 'ceiling') userCeilingTexture = data.url;
                alert("Текстура загружена!");
                if (view3dBtn.classList.contains('active') && lastRoom3d) initThree(lastRoom3d);
            } else {
                alert("Ошибка загрузки: " + data.error);
            }
        } catch(err) {
            alert("Ошибка соединения с сервером");
        }
    };
    input.click();
}

function getTextureUrl(type) {
    if (type === 'wall') {
        if (userWallTexture) return userWallTexture;
        const sel = document.getElementById('wallTexture');
        if (sel && sel.value) {
            return `/static/textures/wall/${sel.value}`;
        }
        return null;
    }
    if (type === 'floor') {
        if (userFloorTexture) return userFloorTexture;
        const sel = document.getElementById('floorTexture');
        if (sel && sel.value) {
            return `/static/textures/floor/${sel.value}`;
        }
        return null;
    }
    if (type === 'ceiling') {
        if (userCeilingTexture) return userCeilingTexture;
        const sel = document.getElementById('ceilingTexture');
        if (sel && sel.value) {
            return `/static/textures/ceiling/${sel.value}`;
        }
        return null;
    }
    return null;
}

function initThree(room3d) {
    const container = document.getElementById('threeContainer');
    if (!container) return;
    if (threeRenderer && threeRenderer.domElement && container.contains(threeRenderer.domElement)) {
        container.removeChild(threeRenderer.domElement);
    }
    if (threeRenderer) threeRenderer.dispose();
    if (threeControls) threeControls.dispose();

    const width = container.clientWidth;
    const height = container.clientHeight;
    threeScene = new THREE.Scene();
    threeScene.background = new THREE.Color(0x111122);

    const centerX = room3d.length / 2;
    const centerZ = room3d.width / 2;
    const camY = 1.5;
    threeCamera = new THREE.PerspectiveCamera(75, width/height, 0.1, 1000);
    threeCamera.position.set(centerX, camY, centerZ);
    threeCamera.lookAt(centerX, camY, centerZ);

    threeRenderer = new THREE.WebGLRenderer({ antialias: true });
    threeRenderer.setSize(width, height);
    threeRenderer.shadowMap.enabled = true;
    container.appendChild(threeRenderer.domElement);

    threeControls = new THREE.OrbitControls(threeCamera, threeRenderer.domElement);
    threeControls.enableDamping = true;
    threeControls.target.set(centerX, room3d.height/2, centerZ);
    threeControls.update();

    const ambientLight = new THREE.AmbientLight(0x404060);
    threeScene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(room3d.length, room3d.height*2, room3d.width);
    dirLight.castShadow = true;
    threeScene.add(dirLight);
    const fillLight = new THREE.PointLight(0xccaa88, 0.5);
    fillLight.position.set(centerX, room3d.height*0.8, centerZ);
    threeScene.add(fillLight);

    function applyTexture(material, url, colorFallback, repeatX, repeatY) {
        if (!url) {
            material.color.set(colorFallback);
            return;
        }
        new THREE.TextureLoader().load(url,
            (tex) => {
                tex.wrapS = THREE.RepeatWrapping;
                tex.wrapT = THREE.RepeatWrapping;
                tex.repeat.set(repeatX, repeatY);
                tex.minFilter = THREE.LinearMipmapLinearFilter;
                tex.magFilter = THREE.LinearFilter;
                material.map = tex;
                material.needsUpdate = true;
            },
            undefined,
            () => { material.color.set(colorFallback); }
        );
        material.color.set(colorFallback);
    }

    // Пол
    const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.1 });
    const floorTextureUrl = getTextureUrl('floor');
    const repeatFloorX = room3d.length / 2;
    const repeatFloorY = room3d.width / 2;
    applyTexture(floorMat, floorTextureUrl, room3d.floorColor, repeatFloorX, repeatFloorY);
    const floorPlane = new THREE.Mesh(new THREE.PlaneGeometry(room3d.length, room3d.width), floorMat);
    floorPlane.rotation.x = -Math.PI/2;
    floorPlane.position.set(centerX, 0, centerZ);
    floorPlane.receiveShadow = true;
    threeScene.add(floorPlane);

    // Стены
    const wallMat = new THREE.MeshStandardMaterial({ roughness: 0.4 });
    if (room3d.wallFinish === 'wallpaper') {
        const wallTextureUrl = getTextureUrl('wall');
        const repeatWallX = room3d.length / 2;
        const repeatWallY = room3d.height / 2;
        applyTexture(wallMat, wallTextureUrl, room3d.wallColor, repeatWallX, repeatWallY);
    } else {
        wallMat.color.set(room3d.wallColor);
    }
    const wallThick = 0.1;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(room3d.length, room3d.height, wallThick), wallMat);
    backWall.position.set(centerX, room3d.height/2, room3d.width);
    threeScene.add(backWall);
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(room3d.length, room3d.height, wallThick), wallMat);
    frontWall.position.set(centerX, room3d.height/2, 0);
    threeScene.add(frontWall);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, room3d.height, room3d.width), wallMat);
    leftWall.position.set(0, room3d.height/2, centerZ);
    threeScene.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, room3d.height, room3d.width), wallMat);
    rightWall.position.set(room3d.length, room3d.height/2, centerZ);
    threeScene.add(rightWall);

    // Потолок
    const ceilMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    if (room3d.ceilingType === 'stretch') {
        const ceilingTextureUrl = getTextureUrl('ceiling');
        const repeatCeilX = room3d.length / 2;
        const repeatCeilY = room3d.width / 2;
        applyTexture(ceilMat, ceilingTextureUrl, room3d.ceilingColor, repeatCeilX, repeatCeilY);
    } else {
        ceilMat.color.set(room3d.ceilingColor);
    }
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(room3d.length, room3d.width), ceilMat);
    ceiling.rotation.x = Math.PI/2;
    ceiling.position.set(centerX, room3d.height, centerZ);
    threeScene.add(ceiling);

    // Мебель
    const furnitureColors = {
        bed: 0xb87c4f, sofa: 0x6b8e23, table: 0xcd853f, chair: 0xd2691e,
        wardrobe: 0x8b5a2b, fridge: 0xffffff, stove: 0x333333, bathtub: 0xadd8e6,
        toilet: 0xeeeeee, washbasin: 0xdddddd, default: 0xaaaaaa
    };
    room3d.furniture.forEach(f => {
        const color = furnitureColors[f.type] || furnitureColors.default;
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3 });
        const box = new THREE.Mesh(new THREE.BoxGeometry(f.w, f.height, f.h), mat);
        box.position.set(f.x, f.height / 2, f.z);
        box.rotation.y = f.rotation * Math.PI/180;
        box.castShadow = true;
        box.receiveShadow = true;
        threeScene.add(box);
    });

    animateThree();
}

function animateThree() {
    if (!threeRenderer || !threeScene || !threeCamera) return;
    requestAnimationFrame(animateThree);
    if (threeControls) threeControls.update();
    threeRenderer.render(threeScene, threeCamera);
}

// ---------- Переключение 2D/3D ----------
const view2dBtn = document.getElementById('view2dBtn');
const view3dBtn = document.getElementById('view3dBtn');
const canvasContainer = canvas2d;
const threeContainer = document.getElementById('threeContainer');
view2dBtn.addEventListener('click', () => {
    view2dBtn.classList.add('active');
    view3dBtn.classList.remove('active');
    canvasContainer.style.display = 'block';
    threeContainer.style.display = 'none';
});
view3dBtn.addEventListener('click', () => {
    view2dBtn.classList.remove('active');
    view3dBtn.classList.add('active');
    canvasContainer.style.display = 'none';
    threeContainer.style.display = 'block';
    if (lastRoom3d) {
        initThree(lastRoom3d);
    } else {
        console.warn("Сначала рассчитайте смету");
    }
});

// ---------- Кнопка расчёта сметы ----------
document.getElementById('calcBtn').onclick = async () => {
    const wallFinish = document.querySelector('input[name="wallFinish"]:checked').value;
    const furnitureInMeters = furniture.map(f => ({
        type: f.type,
        x: f.x,
        y: f.y,
        w: f.w,
        h: f.h,
        height: f.height,
        rotation: f.rotation
    }));
    const roomData = {
        room_type: roomTypeSelect.value,
        length: roomLengthM,
        width: roomWidthM,
        height: roomHeightM,
        windows: [], doors: [],
        furniture: furnitureInMeters,
        wall_finish: wallFinish,
        wall_color: wallColorSelect.value,
        floor_type: floorTypeSelect.value,
        floor_color: floorColorSelect.value,
        ceiling_type: ceilingTypeSelect.value,
        ceiling_color: ceilingColorSelect.value,
        lighting: lightingSelect.value,
        wall_texture: document.getElementById('wallTexture')?.value || '',
        floor_texture: document.getElementById('floorTexture')?.value || '',
        ceiling_texture: document.getElementById('ceilingTexture')?.value || ''
    };
    try {
        const res = await fetch('/calculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(roomData)
        });
        const data = await res.json();
        document.getElementById('results').style.display = 'block';

        const est = data.estimate;
        let wallLine = est.wallpaper_rolls > 0 ? `<li>Обои: ${est.wallpaper_rolls} рул.</li>` : `<li>Краска: ${est.paint_liters} л</li>`;
        document.getElementById('estimateResult').innerHTML = `
            <h4>📋 Смета</h4>
            <ul>
                ${wallLine}
                <li>Плитка: ${est.tile_m2} м²</li>
                <li>Ламинат: ${est.laminate_m2} м²</li>
                <li>Потолок: ${est.ceiling_cost} руб.</li>
                <li>Освещение: ${est.lighting_cost} руб.</li>
                <li><strong>Материалы: ${est.material_cost} руб.</strong></li>
                <li><strong>Мебель: ${est.furniture_cost} руб.</strong></li>
                <li><strong>Итого: ${est.total_cost} руб.</strong></li>
            </ul>
        `;

        let prodHtml = '<h4>🛍️ Рекомендуемые товары</h4><div class="products-grid">';
        if (data.products && Object.keys(data.products).length) {
            for (let [cat, items] of Object.entries(data.products)) {
                if (!items.length) continue;
                prodHtml += `<div class="category-title">${cat}</div>`;
                items.forEach(p => {
                    prodHtml += `
                        <div class="product-card">
                            <img src="${p.image || 'https://via.placeholder.com/200x140?text=Нет+фото'}" alt="${p.name}">
                            <h4>${p.name}</h4>
                            <div class="price">💰 ${p.price} руб.</div>
                            <div class="rating">⭐ ${p.rating}</div>
                            <a href="${p.url}" target="_blank">Купить →</a>
                        </div>
                    `;
                });
            }
        } else {
            prodHtml += '<p>Товары не найдены</p>';
        }
        prodHtml += '</div>';
        document.getElementById('productsResult').innerHTML = prodHtml;

        if (data.room3d) {
            lastRoom3d = data.room3d;
            if (view3dBtn.classList.contains('active')) {
                initThree(lastRoom3d);
            }
        }
    } catch (err) {
        console.error("Ошибка запроса:", err);
        alert("Не удалось рассчитать смету. Проверьте соединение с сервером.");
    }
};

// Слушатели для мгновенного обновления 2D цвета
wallColorSelect.addEventListener('input', draw2D);
floorColorSelect.addEventListener('input', draw2D);
ceilingColorSelect.addEventListener('input', draw2D);

// ---------- Обработчики для текстур (предпросмотр, загрузка, показ блоков) ----------
const wallFinishRadios = document.querySelectorAll('input[name="wallFinish"]');
function toggleWallTextureBlock() {
    const block = document.getElementById('wallTextureBlock');
    if (block) {
        const isWallpaper = document.querySelector('input[name="wallFinish"]:checked')?.value === 'wallpaper';
        block.style.display = isWallpaper ? 'flex' : 'none';
    }
}
wallFinishRadios.forEach(r => r.addEventListener('change', toggleWallTextureBlock));
toggleWallTextureBlock();

function toggleCeilingTextureBlock() {
    const block = document.getElementById('ceilingTextureBlock');
    if (block) {
        const isStretch = ceilingTypeSelect.value === 'stretch';
        block.style.display = isStretch ? 'flex' : 'none';
    }
}
ceilingTypeSelect.addEventListener('change', toggleCeilingTextureBlock);
toggleCeilingTextureBlock();

function showPreview(type) {
    let url = null;
    if (type === 'wall') url = getTextureUrl('wall');
    else if (type === 'floor') url = getTextureUrl('floor');
    else if (type === 'ceiling') url = getTextureUrl('ceiling');
    if (!url) { alert("Сначала выберите или загрузите текстуру."); return; }
    const modal = document.getElementById('texturePreviewModal');
    const img = document.getElementById('previewImage');
    img.src = url;
    modal.style.display = 'flex';
}
document.getElementById('previewWallTexture')?.addEventListener('click', () => showPreview('wall'));
document.getElementById('previewFloorTexture')?.addEventListener('click', () => showPreview('floor'));
document.getElementById('previewCeilingTexture')?.addEventListener('click', () => showPreview('ceiling'));

document.getElementById('uploadWallTextureBtn')?.addEventListener('click', () => uploadUserTexture('wall'));
document.getElementById('uploadFloorTextureBtn')?.addEventListener('click', () => uploadUserTexture('floor'));
document.getElementById('uploadCeilingTextureBtn')?.addEventListener('click', () => uploadUserTexture('ceiling'));

document.getElementById('closePreviewBtn')?.addEventListener('click', () => {
    document.getElementById('texturePreviewModal').style.display = 'none';
});

// Инициализация
updateFurniturePalette();
roomTypeSelect.addEventListener('change', updateFurniturePalette);
updateRoomDimensions();
draw2D();