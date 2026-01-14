// static/canvas.js
// Fixed-size 1200x1200 canvas. Origin at center (600,600).
// Scale: 1px = 1cm, so 100px = 10cm, 1000px = 1m

const CANVAS_W = 1200;
const CANVAS_H = 1200;
const CX = CANVAS_W / 2; // 600
const CY = CANVAS_H / 2; // 600
const SEMI_RADIUS = 200; // exact 200 px
// Car dimensions: 4.3m (430cm) × 1.73m (173cm)
const CAR_W = 173;  // 1.73m width in pixels (1px = 1cm)
const CAR_H = 430;  // 4.3m length in pixels (1px = 1cm)
let plot_phone_anchor = 0;
let phone = { x: 0, y: 0, status: 0 };

// setup canvas
const canvas = document.getElementById('vizCanvas');
const ctx = canvas.getContext('2d');

// load car image from static/car.png
const carImg = new Image();
carImg.src = '/static/car.png';
let carLoaded = false;
carImg.onload = () => { carLoaded = true; render(); };
carImg.onerror = () => { carLoaded = false; render(); };

// load phone image from static/phone.png
const phoneImg = new Image();
phoneImg.src = '/static/phone.png';
let phoneLoaded = false;
phoneImg.onload = () => { phoneLoaded = true; render(); };
phoneImg.onerror = () => { phoneLoaded = false; render(); };

// draw 10x10cm grid with meter markings
function drawGrid() {
  ctx.save();

  // 10cm grid lines (subtle)
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1;

  // Vertical lines (10cm spacing)
  for (let gx = -600; gx <= 600; gx += 10) {
    const x = CX + gx;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_H);
    ctx.stroke();
  }

  // Horizontal lines (10cm spacing)
  for (let gy = -600; gy <= 600; gy += 10) {
    const y = CY - gy;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_W, y);
    ctx.stroke();
  }

  // Meter lines (every 100cm = 1m) - more prominent
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;

  // Vertical meter lines (up to 5m = 500cm)
  for (let mx = -500; mx <= 500; mx += 100) {
    const x = CX + mx;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_H);
    ctx.stroke();
  }

  // Horizontal meter lines (up to 5m = 500cm)
  for (let my = -500; my <= 500; my += 100) {
    const y = CY - my;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_W, y);
    ctx.stroke();
  }

  // Draw center axes (origin) - most prominent
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 3;
  // Vertical center line
  ctx.beginPath();
  ctx.moveTo(CX, 0);
  ctx.lineTo(CX, CANVAS_H);
  ctx.stroke();
  // Horizontal center line
  ctx.beginPath();
  ctx.moveTo(0, CY);
  ctx.lineTo(CANVAS_W, CY);
  ctx.stroke();

  // Add meter labels (1m, 2m, 3m, 4m, 5m)
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.font = 'bold 14px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  // X-axis meter labels (bottom of center line)
  for (let mx = -500; mx <= 500; mx += 100) {
    if (mx !== 0) {
      const x = CX + mx;
      const meters = Math.abs(mx / 100);
      ctx.fillText(`${meters}m`, x, CY + 8);
    }
  }

  // Y-axis meter labels (left of center line)
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let my = -500; my <= 500; my += 100) {
    if (my !== 0) {
      const y = CY - my;
      const meters = Math.abs(my / 100);
      ctx.fillText(`${meters}m`, CX - 8, y);
    }
  }

  // Origin label
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('0', CX + 5, CY + 5);

  ctx.restore();
}

// draw detection zone (1.5m around car when phone detected)
function drawDetectionZone() {
  // If phone is detected within range (status = 1), show green zone
  if (phone.status === 1) {
    ctx.save();

    // Calculate 1.5m (150cm) zone around the car
    const ZONE_RADIUS = 150; // 1.5m in pixels (1px = 1cm)
    const zoneWidth = CAR_W + (2 * ZONE_RADIUS);
    const zoneHeight = CAR_H + (2 * ZONE_RADIUS);
    const zoneX = CX - zoneWidth / 2;
    const zoneY = CY - zoneHeight / 2;

    // Draw green semi-transparent rectangle
    ctx.fillStyle = 'rgba(0,255,0,0.15)';
    ctx.fillRect(zoneX, zoneY, zoneWidth, zoneHeight);

    // Draw green border
    ctx.strokeStyle = 'rgba(0,200,0,0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(zoneX, zoneY, zoneWidth, zoneHeight);

    // Add glow effect
    ctx.shadowBlur = 20;
    ctx.shadowColor = 'rgba(0,255,0,0.3)';
    ctx.strokeRect(zoneX, zoneY, zoneWidth, zoneHeight);

    ctx.restore();
  }
}

// draw car centered
function drawCar() {
  const x = CX - CAR_W / 2;
  const y = CY - CAR_H / 2;

  if (carLoaded) {
    ctx.drawImage(carImg, x, y, CAR_W, CAR_H);
  } else {
    // placeholder rectangle
    ctx.save();
    ctx.fillStyle = '#2b74c7';
    roundRect(ctx, x, y, CAR_W, CAR_H, 12);
    ctx.fill();
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// draw phone point: mapping 1:1 pixels (cx + x, cy - y)
function drawPhonePoint() {
  const px = CX + phone.x;
  const py = CY - phone.y;

  ctx.save();

  if (phoneLoaded) {
    // Draw phone image with realistic size
    // Typical smartphone: ~16cm length x 8cm width
    const phoneWidth = 8;   // 8cm width
    const phoneHeight = 16;  // 16cm length

    // Draw the phone image
    ctx.drawImage(phoneImg, px - phoneWidth / 2, py - phoneHeight / 2, phoneWidth, phoneHeight);

    // Apply red color overlay
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(px - phoneWidth / 2, py - phoneHeight / 2, phoneWidth, phoneHeight);
    ctx.globalCompositeOperation = 'source-over';

    // Add a red outline for better visibility
    ctx.strokeStyle = 'rgba(255,0,0,0.8)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px - phoneWidth / 2, py - phoneHeight / 2, phoneWidth, phoneHeight);
  } else {
    // Fallback to red dot if image not loaded
    ctx.beginPath();
    ctx.fillStyle = '#ff0000';
    ctx.shadowBlur = 16;
    ctx.shadowColor = '#ff6666';
    ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// main render
function render() {
  // white background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // border
  ctx.strokeStyle = '#bfbfbf';
  ctx.strokeRect(0.5, 0.5, CANVAS_W - 1, CANVAS_H - 1);

  drawGrid();
  drawDetectionZone();  // Draw green zone if phone detected
  drawCar();
  if (plot_phone_anchor != 1) { drawPhonePoint(); }
  updateInfoBox();
}

function updateInfoBox() {
  const info = document.getElementById('infoBox');
  let sText = 'Unknown';
  if (phone.status === 1) sText = 'Inside';
  if (phone.status === 2) sText = 'Left';
  if (phone.status === 4) sText = 'Right';
  if (phone.status === 16) sText = 'Outside';
  info.innerHTML = `X: ${phone.x}<br>Y: ${phone.y}<br>Status: ${sText}`;
}

// LED update
function updateLEDs(obj) {
  for (let i = 1; i <= 6; i++) {
    const id = 'A' + i;
    const el = document.getElementById(id);
    if (!el) continue;
    if (obj[id]) {
      el.style.background = 'lime';
      el.style.boxShadow = '0 0 10px rgba(0,255,0,0.85)';
    } else {
      el.style.background = '#8b0000';
      el.style.boxShadow = '0 0 6px rgba(139,0,0,0.9)';
    }
  }
}

// socket.io client
const socket = io();

// listen for phone_position and led_status
socket.on('phone_position', function (data) {
  phone.x = Number(data.x) || 0;
  phone.y = Number(data.y) || 0;
  phone.status = Number(data.status) || 0;
  plot_phone_anchor = phone.status
  render();
});

socket.on('led_status', function (data) {
  updateLEDs(data);
});

// initial draw
render();
