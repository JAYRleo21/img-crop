import './style.css';
import Cropper from 'cropperjs';
import 'cropperjs/dist/cropper.css';

// --- CONFIGURACIÓN ---
const CROP_ASPECT_RATIOS = [
  { label: '2:3', value: 2 / 3 },
  { label: '9:16', value: 9 / 16 },
  { label: '1:1', value: 1 },
  { label: '3:2', value: 3 / 2 },
  { label: '16:9', value: 16 / 9 },
  { label: 'Libre', value: NaN },
];

// --- ELEMENTOS DEL DOM ---
const dropArea = document.getElementById('drop-area');
const changeImageZone = document.getElementById('change-image-zone');
const fileInput = document.getElementById('file-input');
const imagePreviewContainer = document.querySelector('.image-preview-container');
const imagePreview = document.getElementById('image-preview');
const downloadButton = document.getElementById('download-button');
const aspectRatioButtonsContainer = document.getElementById('aspect-ratio-buttons');

const prefixInput = document.getElementById('prefix-input');
const nameInput = document.getElementById('name-input');
const randomNameCheckbox = document.getElementById('random-name-checkbox');
const formatSelect = document.getElementById('format-select');
const widthInput = document.getElementById('width-input');
const heightInput = document.getElementById('height-input');

// --- ESTADO DE LA APLICACIÓN ---
let originalFileName = '';

// --- INICIALIZACIÓN ---
function initialize() {
  setupAspectRatioButtons();
  setupEventListeners();
}

function setupAspectRatioButtons() {
  CROP_ASPECT_RATIOS.forEach((ratio, index) => {
    const button = document.createElement('button');
    button.innerText = ratio.label;
    button.dataset.ratio = ratio.value;
    if (index === 0) button.classList.add('active');
    aspectRatioButtonsContainer.appendChild(button);
  });
}

// --- MANEJO DE EVENTOS ---
function setupEventListeners() {
  // Asignar eventos a ambas zonas de carga
  [dropArea, changeImageZone].forEach(zone => {
    zone.addEventListener('click', () => fileInput.click());
    
    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('dragover');
    });

    zone.addEventListener('dragleave', () => {
      zone.classList.remove('dragover');
    });

    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('dragover');
      if (e.dataTransfer.files.length > 0) {
        fileInput.files = e.dataTransfer.files;
        handleFileSelect({ target: fileInput });
      }
    });
  });

  fileInput.addEventListener('change', handleFileSelect);
  aspectRatioButtonsContainer.addEventListener('click', handleAspectRatioChange);
  downloadButton.addEventListener('click', handleDownload);
}

// --- LÓGICA PRINCIPAL ---
function handleFileSelect(event) {
  const file = event.target.files[0];
  if (!file || !file.type.startsWith('image/')) {
    return;
  }

  originalFileName = file.name.split('.').slice(0, -1).join('.');
  nameInput.value = originalFileName;

  const reader = new FileReader();
  reader.onload = (e) => {
    imagePreview.src = e.target.result;
    
    // Actualizar visibilidad de las zonas
    imagePreviewContainer.style.display = 'block';
    dropArea.style.display = 'none';
    changeImageZone.hidden = false;
    
    if (imagePreview.cropper) {
      imagePreview.cropper.destroy();
    }

    new Cropper(imagePreview, {
      aspectRatio: CROP_ASPECT_RATIOS[0].value,
      viewMode: 1,
      autoCropArea: 1,
      responsive: true,
      background: false,
    });

    downloadButton.disabled = false;
  };
  reader.readAsDataURL(file);
}

function handleAspectRatioChange(event) {
  if (event.target.tagName !== 'BUTTON' || !imagePreview.cropper) {
    return;
  }
  const ratio = parseFloat(event.target.dataset.ratio);
  imagePreview.cropper.setAspectRatio(ratio);

  const buttons = aspectRatioButtonsContainer.querySelectorAll('button');
  buttons.forEach(btn => btn.classList.remove('active'));
  event.target.classList.add('active');
}

function handleDownload() {
  if (!imagePreview.cropper) return;

  const sourceCanvas = imagePreview.cropper.getCroppedCanvas();
  let outputWidth = parseInt(widthInput.value, 10);
  let outputHeight = parseInt(heightInput.value, 10);
  const aspectRatio = sourceCanvas.width / sourceCanvas.height;

  if (outputWidth && !outputHeight) {
    outputHeight = Math.round(outputWidth / aspectRatio);
  } else if (!outputWidth && outputHeight) {
    outputWidth = Math.round(outputHeight * aspectRatio);
  }

  let finalCanvas = sourceCanvas;
  if (outputWidth && outputHeight) {
    const resizedCanvas = document.createElement('canvas');
    resizedCanvas.width = outputWidth;
    resizedCanvas.height = outputHeight;
    const ctx = resizedCanvas.getContext('2d');
    ctx.drawImage(sourceCanvas, 0, 0, outputWidth, outputHeight);
    finalCanvas = resizedCanvas;
  }

  const mimeType = formatSelect.value;
  const quality = mimeType === 'image/jpeg' ? 0.9 : 1.0;
  const fileExtension = mimeType.split('/')[1] === 'jpeg' ? 'jpg' : mimeType.split('/')[1];
  const finalFileName = getFinalFileName(fileExtension);

  finalCanvas.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = finalFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, mimeType, quality);
}

function getFinalFileName(extension) {
  const prefix = prefixInput.value.trim();
  let baseName = nameInput.value.trim();
  if (randomNameCheckbox.checked) {
    baseName = Math.random().toString(36).substring(2, 10);
  }
  if (!baseName) {
    baseName = 'imagen-recortada';
  }
  return `${prefix}${baseName}.${extension}`;
}

// --- INICIAR LA APLICACIÓN ---
initialize();
