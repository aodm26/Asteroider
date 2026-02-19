import * as THREE from 'three';

// --- 1. CORE STATE (Defined first to prevent errors) ---
const keys = {}; // This was the missing line!
let score = 0;
const bullets = [];
const asteroids = [];

// --- 2. SCENE SETUP ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000205);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// --- 3. LIGHTING ---
const ambient = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.position.set(5, 10, 5);
scene.add(sun);

// --- 4. PLAYER SHIP ---
const playerGroup = new THREE.Group();
const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 1.2), new THREE.MeshStandardMaterial({ color: 0x888888 }));
const wings = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 0.4), new THREE.MeshStandardMaterial({ color: 0x00aaff }));
playerGroup.add(body, wings);
scene.add(playerGroup);

camera.position.set(0, 15, 20); 
camera.lookAt(0, 0, -5);

// --- 5. STARFIELD ---
const starGeo = new THREE.BufferGeometry();
const starStaff = [];
for(let i=0; i<3000; i++) {
    starStaff.push(THREE.MathUtils.randFloatSpread(200), THREE.MathUtils.randFloatSpread(200), THREE.MathUtils.randFloatSpread(200));
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starStaff, 3));
const starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.1 }));
scene.add(starField);

// --- 6. LEADERBOARD & UI ---
function displayLeaderboard() {
    const lb = document.getElementById('leaderboard');
    if (!lb) return;
    let scores = JSON.parse(localStorage.getItem('highscores') || '[]');
    lb.innerHTML = "TOP SCORES:<br>" + scores.map((s, i) => `${i+1}. ${s}`).join('<br>');
}

function saveScore(newScore) {
    let scores = JSON.parse(localStorage.getItem('highscores') || '[]');
    scores.push(newScore);
    scores.sort((a, b) => b - a);
    localStorage.setItem('highscores', JSON.stringify(scores.slice(0, 5)));
    displayLeaderboard();
}

// --- 7. INPUT HANDLING ---
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { 
    keys[e.code] = false; 
    if(e.code === 'Space') spawnBullet();
});

function spawnBullet() {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.15), new THREE.MeshBasicMaterial({color: 0xfff000}));
    b.position.copy(playerGroup.position);
    scene.add(b);
    bullets.push(b);
}

function spawnAsteroid() {
    const a = new THREE.Mesh(
        new THREE.IcosahedronGeometry(Math.random() + 0.5, 1),
        new THREE.MeshStandardMaterial({ color: 0x555555, flatShading: true })
    );
    a.position.set(THREE.MathUtils.randFloatSpread(30), 0, -60);
    scene.add(a);
    asteroids.push(a);
}
setInterval(spawnAsteroid, 2000);

// --- 8. THE GAME LOOP ---
function animate() {
    requestAnimationFrame(animate);

    // Movement (Half Speed: 0.1)
    const moveSpeed = 0.1;
    if (keys['KeyA'] || keys['ArrowLeft']) playerGroup.position.x -= moveSpeed;
    if (keys['KeyD'] || keys['ArrowRight']) playerGroup.position.x += moveSpeed;
    if (keys['KeyW'] || keys['ArrowUp']) playerGroup.position.z -= moveSpeed;
    if (keys['KeyS'] || keys['ArrowDown']) playerGroup.position.z += moveSpeed;

    // Background Scroll
    starField.position.z += 0.02;
    if(starField.position.z > 50) starField.position.z = 0;

    // Bullet Logic
    for(let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].position.z -= 0.4;
        if(bullets[i].position.z < -100) {
            scene.remove(bullets[i]);
            bullets.splice(i, 1);
        }
    }

    // Asteroid Logic & Collisions
    for(let i = asteroids.length - 1; i >= 0; i--) {
        asteroids[i].position.z += 0.1; 
        
        // Player Collision
        if(playerGroup.position.distanceTo(asteroids[i].position) < 1.5) {
            saveScore(score);
            alert("BOOM! Game Over. Score: " + score);
            location.reload(); 
            return;
        }

        // Bullet Collision
        for(let j = bullets.length - 1; j >= 0; j--) {
            if(bullets[j] && bullets[j].position.distanceTo(asteroids[i].position) < 1.5) {
                scene.remove(asteroids[i]);
                asteroids.splice(i, 1);
                scene.remove(bullets[j]);
                bullets.splice(j, 1);
                score += 100;
                const scoreDisplay = document.getElementById('score');
                if(scoreDisplay) scoreDisplay.innerText = score;
                break;
            }
        }
    }

    renderer.render(scene, camera);
}

// Initialize
displayLeaderboard();
animate();

// Handle Resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});