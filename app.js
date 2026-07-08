/**
 * Markify - Batch Image Watermarker
 * Core Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // State management
    const state = {
        logo: null,          // { img: Image, name: string, width: number, height: number }
        images: [],          // Array of { id: string, name: string, file: File, img: Image, originalWidth: number, originalHeight: number }
        config: {
            position: 'top-right',
            size: 15,        // percentage of image width
            opacity: 80,     // percentage (10-100)
            margin: 3        // percentage of image width/height
        },
        activeInspectorId: null
    };

    // DOM Elements
    const elements = {
        // Dropzones & Inputs
        logoDropzone: document.getElementById('logo-dropzone'),
        logoInput: document.getElementById('logo-input'),
        logoDropzoneContent: document.getElementById('logo-dropzone-content'),
        logoPreviewContainer: document.getElementById('logo-preview-container'),
        logoPreviewImg: document.getElementById('logo-preview-img'),
        btnRemoveLogo: document.getElementById('btn-remove-logo'),

        imagesDropzone: document.getElementById('images-dropzone'),
        imagesInput: document.getElementById('images-input'),
        imagesInfoBar: document.getElementById('images-info-bar'),
        imagesCountText: document.getElementById('images-count-text'),
        btnClearImages: document.getElementById('btn-clear-images'),

        // Controls
        posBtns: document.querySelectorAll('.pos-btn'),
        rangeSize: document.getElementById('range-size'),
        valSize: document.getElementById('val-size'),
        rangeOpacity: document.getElementById('range-opacity'),
        valOpacity: document.getElementById('val-opacity'),
        rangeMargin: document.getElementById('range-margin'),
        valMargin: document.getElementById('val-margin'),
        
        // Actions
        btnDownloadAll: document.getElementById('btn-download-all'),
        btnDemo: document.getElementById('btn-demo'),
        btnEmptyDemo: document.getElementById('btn-empty-demo'),

        // Previews & Display
        previewsEmptyState: document.getElementById('previews-empty-state'),
        previewGrid: document.getElementById('preview-grid'),
        badgeCount: document.getElementById('badge-count'),
        badgeLogo: document.getElementById('badge-logo'),

        // Modal
        inspectorModal: document.getElementById('inspector-modal'),
        modalBackdrop: document.getElementById('modal-backdrop'),
        modalTitle: document.getElementById('modal-title'),
        modalOriginalImg: document.getElementById('modal-original-img'),
        modalWatermarkedCanvas: document.getElementById('modal-watermarked-canvas'),
        modalDimensions: document.getElementById('modal-dimensions'),
        btnModalDownload: document.getElementById('btn-modal-download'),
        btnCloseModal: document.getElementById('btn-close-modal'),

        // Toast
        progressToast: document.getElementById('progress-toast'),
        toastTitle: document.getElementById('toast-title'),
        toastProgressBar: document.getElementById('toast-progress-bar')
    };

    // ==========================================================================
    // 1. Initialization & Event Listeners
    // ==========================================================================
    initEvents();

    function initEvents() {
        // Drag & Drop for Logo
        setupDragAndDrop(elements.logoDropzone, handleLogoSelect);
        elements.logoInput.addEventListener('change', (e) => handleLogoSelect(e.target.files[0]));
        elements.btnRemoveLogo.addEventListener('click', (e) => {
            e.stopPropagation();
            removeLogo();
        });

        // Drag & Drop for Source Images
        setupDragAndDrop(elements.imagesDropzone, handleImagesSelect);
        elements.imagesInput.addEventListener('change', (e) => handleImagesSelect(e.target.files));
        elements.btnClearImages.addEventListener('click', clearImages);

        // Position Control Selector
        elements.posBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                elements.posBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.config.position = btn.dataset.position;
                renderAllPreviews();
            });
        });

        // Sliders (input event updates live in real-time)
        elements.rangeSize.addEventListener('input', (e) => {
            state.config.size = parseInt(e.target.value);
            elements.valSize.textContent = `${state.config.size}%`;
            renderAllPreviews();
        });

        elements.rangeOpacity.addEventListener('input', (e) => {
            state.config.opacity = parseInt(e.target.value);
            elements.valOpacity.textContent = `${state.config.opacity}%`;
            renderAllPreviews();
        });

        elements.rangeMargin.addEventListener('input', (e) => {
            state.config.margin = parseInt(e.target.value);
            elements.valMargin.textContent = `${state.config.margin}%`;
            renderAllPreviews();
        });

        // Demo Actions
        elements.btnDemo.addEventListener('click', loadDemoData);
        elements.btnEmptyDemo.addEventListener('click', loadDemoData);

        // Global Download Actions
        elements.btnDownloadAll.addEventListener('click', downloadAllAsZip);

        // Modal closures
        elements.btnCloseModal.addEventListener('click', closeModal);
        elements.modalBackdrop.addEventListener('click', closeModal);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeModal();
        });
    }

    // Drag and drop helper
    function setupDragAndDrop(dropzoneElement, callback) {
        ['dragenter', 'dragover'].forEach(eventName => {
            dropzoneElement.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzoneElement.classList.add('dragover');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropzoneElement.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzoneElement.classList.remove('dragover');
            }, false);
        });

        dropzoneElement.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files && files.length > 0) {
                if (dropzoneElement.id === 'logo-dropzone') {
                    callback(files[0]);
                } else {
                    callback(files);
                }
            }
        });
    }

    // ==========================================================================
    // 2. File Loading & Processing
    // ==========================================================================

    // Handle single logo image selection
    function handleLogoSelect(file) {
        if (!file || !file.type.startsWith('image/')) {
            alert('Please select a valid image file for the logo.');
            return;
        }

        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                state.logo = {
                    img: img,
                    name: file.name,
                    width: img.naturalWidth,
                    height: img.naturalHeight
                };
                
                // Show in UI
                elements.logoDropzoneContent.classList.add('hidden');
                elements.logoPreviewContainer.classList.remove('hidden');
                elements.logoPreviewImg.src = e.target.result;
                elements.badgeLogo.classList.remove('hidden');
                
                renderAllPreviews();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    // Remove current logo
    function removeLogo() {
        state.logo = null;
        elements.logoInput.value = '';
        elements.logoPreviewContainer.classList.add('hidden');
        elements.logoDropzoneContent.classList.remove('hidden');
        elements.badgeLogo.classList.add('hidden');
        renderAllPreviews();
    }

    // Handle multiple source image selection
    function handleImagesSelect(fileList) {
        if (!fileList || fileList.length === 0) return;

        const filesArray = Array.from(fileList).filter(file => file.type.startsWith('image/'));
        if (filesArray.length === 0) {
            alert('Please select valid image files.');
            return;
        }

        let loadedCount = 0;
        const totalToLoad = filesArray.length;

        // Display simple loading indicator on UI if needed, but since it's local it's super fast
        filesArray.forEach(file => {
            const reader = new FileReader();
            reader.onload = function(e) {
                const img = new Image();
                img.onload = function() {
                    const imageId = 'img_' + Math.random().toString(36).substr(2, 9);
                    state.images.push({
                        id: imageId,
                        name: file.name,
                        file: file,
                        img: img,
                        originalWidth: img.naturalWidth,
                        originalHeight: img.naturalHeight
                    });

                    loadedCount++;
                    if (loadedCount === totalToLoad) {
                        updateImagesUI();
                    }
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    // Update images UI and recalculate previews
    function updateImagesUI() {
        const hasImages = state.images.length > 0;
        
        // Show/hide empty state
        if (hasImages) {
            elements.previewsEmptyState.classList.add('hidden');
            elements.previewGrid.classList.remove('hidden');
            elements.imagesInfoBar.classList.remove('hidden');
            elements.btnDownloadAll.disabled = false;
        } else {
            elements.previewsEmptyState.classList.remove('hidden');
            elements.previewGrid.classList.add('hidden');
            elements.imagesInfoBar.classList.add('hidden');
            elements.btnDownloadAll.disabled = true;
        }

        // Update counts
        elements.imagesCountText.textContent = `${state.images.length} image${state.images.length === 1 ? '' : 's'} loaded`;
        elements.badgeCount.textContent = `${state.images.length} Image${state.images.length === 1 ? '' : 's'}`;

        // Regenerate the grid
        rebuildPreviewGrid();
    }

    // Clear all source images
    function clearImages() {
        state.images = [];
        elements.imagesInput.value = '';
        updateImagesUI();
    }

    // ==========================================================================
    // 3. Canvas Rendering & Preview Generation
    // ==========================================================================

    // Rebuild the HTML preview cards in the grid
    function rebuildPreviewGrid() {
        elements.previewGrid.innerHTML = '';
        
        state.images.forEach(image => {
            // Create Card Element
            const card = document.createElement('div');
            card.className = 'preview-card';
            card.dataset.id = image.id;

            // Canvas wrapper
            const wrapper = document.createElement('div');
            wrapper.className = 'preview-card-img-wrapper';
            
            const canvas = document.createElement('canvas');
            canvas.id = `canvas_${image.id}`;
            wrapper.appendChild(canvas);

            // Overlay for zooming / comparing
            const overlay = document.createElement('div');
            overlay.className = 'preview-card-overlay';
            
            const inspectBtn = document.createElement('button');
            inspectBtn.className = 'overlay-btn';
            inspectBtn.innerHTML = '<i class="fa-solid fa-maximize"></i>';
            inspectBtn.title = 'Compare / Inspect';
            inspectBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openInspector(image.id);
            });
            overlay.appendChild(inspectBtn);
            wrapper.appendChild(overlay);

            // Double click wrapper to inspect
            wrapper.addEventListener('click', () => openInspector(image.id));

            // Info Bar details at bottom
            const info = document.createElement('div');
            info.className = 'preview-card-info';

            const details = document.createElement('div');
            details.className = 'preview-details';

            const name = document.createElement('span');
            name.className = 'preview-name';
            name.textContent = image.name;
            
            const size = document.createElement('span');
            size.className = 'preview-size';
            size.textContent = `${image.originalWidth} × ${image.originalHeight} px`;

            details.appendChild(name);
            details.appendChild(size);

            const downloadBtn = document.createElement('button');
            downloadBtn.className = 'btn-download-single';
            downloadBtn.innerHTML = '<i class="fa-solid fa-download"></i>';
            downloadBtn.title = 'Download watermarked image';
            downloadBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                downloadSingleImage(image.id);
            });

            info.appendChild(details);
            info.appendChild(downloadBtn);

            card.appendChild(wrapper);
            card.appendChild(info);

            elements.previewGrid.appendChild(card);

            // Render watermark immediately onto this card's canvas
            renderWatermarkOnCanvas(image, canvas);
        });
    }

    // Render all currently loaded previews (without recreating HTML nodes)
    function renderAllPreviews() {
        state.images.forEach(image => {
            const canvas = document.getElementById(`canvas_${image.id}`);
            if (canvas) {
                renderWatermarkOnCanvas(image, canvas);
            }
        });

        // If inspector is active, update the inspector canvas as well
        if (state.activeInspectorId) {
            const activeImage = state.images.find(img => img.id === state.activeInspectorId);
            if (activeImage) {
                renderWatermarkOnCanvas(activeImage, elements.modalWatermarkedCanvas);
            }
        }
    }

    // Core Drawing Equation: Draws original image + overlays logo according to config
    function renderWatermarkOnCanvas(imageItem, canvas) {
        const ctx = canvas.getContext('2d');
        const img = imageItem.img;

        // Match resolution of original image for full pixel quality
        canvas.width = imageItem.originalWidth;
        canvas.height = imageItem.originalHeight;

        // 1. Draw base image
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);

        // 2. Overlay Logo if active
        if (state.logo) {
            const logo = state.logo.img;
            
            // Calculate sizes based on configs
            // Size is a percentage of the image width
            const targetWidth = canvas.width * (state.config.size / 100);
            const targetHeight = state.logo.height * (targetWidth / state.logo.width);

            // Margin is percentage of image width/height (whichever makes sense, let's use width)
            const marginPx = canvas.width * (state.config.margin / 100);

            // Coordinate calculations
            let x = 0;
            let y = 0;

            switch (state.config.position) {
                case 'top-left':
                    x = marginPx;
                    y = marginPx;
                    break;
                case 'top-center':
                    x = (canvas.width - targetWidth) / 2;
                    y = marginPx;
                    break;
                case 'top-right':
                    x = canvas.width - targetWidth - marginPx;
                    y = marginPx;
                    break;
                case 'center-left':
                    x = marginPx;
                    y = (canvas.height - targetHeight) / 2;
                    break;
                case 'center':
                    x = (canvas.width - targetWidth) / 2;
                    y = (canvas.height - targetHeight) / 2;
                    break;
                case 'center-right':
                    x = canvas.width - targetWidth - marginPx;
                    y = (canvas.height - targetHeight) / 2;
                    break;
                case 'bottom-left':
                    x = marginPx;
                    y = canvas.height - targetHeight - marginPx;
                    break;
                case 'bottom-center':
                    x = (canvas.width - targetWidth) / 2;
                    y = canvas.height - targetHeight - marginPx;
                    break;
                case 'bottom-right':
                    x = canvas.width - targetWidth - marginPx;
                    y = canvas.height - targetHeight - marginPx;
                    break;
            }

            // Apply opacity and draw logo
            ctx.save();
            ctx.globalAlpha = state.config.opacity / 100;
            
            // Draw image on canvas
            ctx.drawImage(logo, x, y, targetWidth, targetHeight);
            ctx.restore();
        }
    }

    // ==========================================================================
    // 4. Modal / Inspector Operations
    // ==========================================================================
    function openInspector(imageId) {
        const image = state.images.find(img => img.id === imageId);
        if (!image) return;

        state.activeInspectorId = imageId;

        // Fill data
        elements.modalTitle.textContent = `Inspect: ${image.name}`;
        elements.modalOriginalImg.src = image.img.src;
        elements.modalDimensions.textContent = `${image.originalWidth} × ${image.originalHeight} px`;

        // Render watermark on the modal canvas
        renderWatermarkOnCanvas(image, elements.modalWatermarkedCanvas);

        // Show Modal
        elements.inspectorModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden'; // Lock background scroll
    }

    function closeModal() {
        elements.inspectorModal.classList.add('hidden');
        document.body.style.overflow = ''; // Unlock scroll
        state.activeInspectorId = null;
    }

    // Download button inside inspector modal
    elements.btnModalDownload.addEventListener('click', () => {
        if (state.activeInspectorId) {
            downloadSingleImage(state.activeInspectorId);
        }
    });


    // ==========================================================================
    // 5. Image Download & Zip Engine
    // ==========================================================================

    // Download a single watermarked image from a specific card
    function downloadSingleImage(imageId) {
        const image = state.images.find(img => img.id === imageId);
        const canvas = document.getElementById(`canvas_${imageId}`);
        if (!image || !canvas) return;

        showToast("Preparing image...", 30);

        setTimeout(() => {
            // Support downloading as original format if possible, otherwise PNG
            const fileExt = image.name.split('.').pop().toLowerCase();
            let mimeType = 'image/png';
            if (fileExt === 'jpg' || fileExt === 'jpeg') {
                mimeType = 'image/jpeg';
            } else if (fileExt === 'webp') {
                mimeType = 'image/webp';
            }

            canvas.toBlob((blob) => {
                const nameWithoutExt = image.name.substring(0, image.name.lastIndexOf('.')) || image.name;
                saveAs(blob, `${nameWithoutExt}_watermarked.${fileExt}`);
                hideToast();
            }, mimeType, 0.95);
        }, 100);
    }

    // Batch download all watermarked images compiled as a ZIP file
    function downloadAllAsZip() {
        if (state.images.length === 0) return;

        showToast("Initializing ZIP compression...", 10);
        elements.btnDownloadAll.disabled = true;

        const zip = new JSZip();
        let processedCount = 0;
        const total = state.images.length;

        // Offscreen canvas logic so we don't interfere with rendering
        const processNext = (index) => {
            if (index >= total) {
                // Done rendering canvases, compile ZIP
                showToast("Compressing images... This might take a moment.", 90);
                
                zip.generateAsync({ type: 'blob' }, (metadata) => {
                    // Update progress (from 90% to 99%)
                    const subPercent = Math.round(90 + (metadata.percent * 0.09));
                    showToast(`Creating ZIP file... ${Math.round(metadata.percent)}%`, subPercent);
                }).then((content) => {
                    const today = new Date().toISOString().split('T')[0];
                    saveAs(content, `markify_watermarked_${today}.zip`);
                    hideToast();
                    elements.btnDownloadAll.disabled = false;
                }).catch(err => {
                    console.error("ZIP Generation Failed: ", err);
                    alert("ZIP creation failed. You can download images individually.");
                    hideToast();
                    elements.btnDownloadAll.disabled = false;
                });
                return;
            }

            const image = state.images[index];
            const originalCanvas = document.getElementById(`canvas_${image.id}`);
            
            if (originalCanvas) {
                // We extract data directly from the preview canvases since they are already drawn at full original size
                const fileExt = image.name.split('.').pop().toLowerCase();
                let mimeType = 'image/png';
                if (fileExt === 'jpg' || fileExt === 'jpeg') {
                    mimeType = 'image/jpeg';
                } else if (fileExt === 'webp') {
                    mimeType = 'image/webp';
                }

                originalCanvas.toBlob((blob) => {
                    const nameWithoutExt = image.name.substring(0, image.name.lastIndexOf('.')) || image.name;
                    zip.file(`${nameWithoutExt}_watermarked.${fileExt}`, blob);
                    
                    processedCount++;
                    const percent = Math.round((processedCount / total) * 80) + 10; // scale from 10% to 90%
                    showToast(`Adding images to ZIP (${processedCount}/${total})...`, percent);

                    // Run next on next tick to allow UI to breathe/update progress
                    setTimeout(() => processNext(index + 1), 50);
                }, mimeType, 0.95);
            } else {
                processNext(index + 1);
            }
        };

        // Start serial processing to avoid memory spikes
        setTimeout(() => processNext(0), 100);
    }

    // Progress toast controllers
    function showToast(text, percent) {
        elements.toastTitle.textContent = text;
        elements.toastProgressBar.style.width = `${percent}%`;
        elements.progressToast.classList.remove('hidden');
    }

    function hideToast() {
        elements.progressToast.classList.add('hidden');
    }

    // ==========================================================================
    // 6. Demo Data Factory
    // ==========================================================================

    // Populates a sample logo and 3 canvas-generated images
    function loadDemoData() {
        // Show demo loading indicator
        showToast("Generating sample demo assets...", 20);

        // Generate Demo Logo SVG -> Canvas Data URL
        const logoSvg = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
                <defs>
                    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#818cf8" />
                        <stop offset="100%" stop-color="#6366f1" />
                    </linearGradient>
                </defs>
                <circle cx="100" cy="100" r="90" fill="url(#g)" />
                <circle cx="100" cy="100" r="75" fill="none" stroke="#ffffff" stroke-width="4" stroke-dasharray="8 6" />
                <path d="M100 50 L115 82 L150 87 L125 112 L131 147 L100 130 L69 147 L75 112 L50 87 L85 82 Z" fill="#ffffff" />
                <text x="100" y="172" fill="#ffffff" font-family="'Outfit', sans-serif" font-size="16" font-weight="bold" text-anchor="middle" letter-spacing="1">DEMO BRAND</text>
            </svg>
        `;
        
        const logoImg = new Image();
        logoImg.onload = function() {
            state.logo = {
                img: logoImg,
                name: 'demo_brand_logo.svg',
                width: 200,
                height: 200
            };

            // Update Logo UI
            elements.logoDropzoneContent.classList.add('hidden');
            elements.logoPreviewContainer.classList.remove('hidden');
            elements.logoPreviewImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logoSvg);
            elements.badgeLogo.classList.remove('hidden');

            // Generate source images
            generateDemoImages();
        };
        logoImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logoSvg);
    }

    function generateDemoImages() {
        state.images = [];
        
        // Define demo canvases config
        const demoConfigs = [
            {
                name: 'scenic_mountain.jpg',
                width: 1200,
                height: 800,
                color1: '#1e1b4b',
                color2: '#311042',
                subject: '🏔️ Scenic Mountain View',
                desc: '1200 x 800 (Landscape)'
            },
            {
                name: 'urban_portrait.jpg',
                width: 800,
                height: 1200,
                color1: '#064e3b',
                color2: '#022c22',
                subject: '👤 Urban Portrait Shot',
                desc: '800 x 1200 (Portrait)'
            },
            {
                name: 'modern_art_square.jpg',
                width: 1000,
                height: 1000,
                color1: '#7c2d12',
                color2: '#451a03',
                subject: '🎨 Abstract Modern Art',
                desc: '1000 x 1000 (Square)'
            }
        ];

        let completed = 0;

        demoConfigs.forEach(conf => {
            const canvas = document.createElement('canvas');
            canvas.width = conf.width;
            canvas.height = conf.height;
            const ctx = canvas.getContext('2d');

            // Draw rich gradient background
            const grad = ctx.createLinearGradient(0, 0, conf.width, conf.height);
            grad.addColorStop(0, conf.color1);
            grad.addColorStop(1, conf.color2);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, conf.width, conf.height);

            // Draw modern overlay shapes
            ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
            for (let i = 0; i < 5; i++) {
                ctx.beginPath();
                ctx.arc(Math.random() * conf.width, Math.random() * conf.height, Math.random() * conf.width * 0.4, 0, Math.PI * 2);
                ctx.fill();
            }

            // Draw text placeholder
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.round(conf.width * 0.05)}px 'Outfit', sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(conf.subject, conf.width / 2, conf.height / 2);

            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.font = `${Math.round(conf.width * 0.025)}px 'Inter', sans-serif`;
            ctx.fillText(conf.desc, conf.width / 2, conf.height / 2 + (conf.width * 0.06));

            // Load as image
            const img = new Image();
            img.onload = function() {
                const imageId = 'img_' + Math.random().toString(36).substr(2, 9);
                state.images.push({
                    id: imageId,
                    name: conf.name,
                    img: img,
                    originalWidth: conf.width,
                    originalHeight: conf.height
                });

                completed++;
                showToast("Generating sample demo assets...", 20 + Math.round((completed / 3) * 60));

                if (completed === demoConfigs.length) {
                    hideToast();
                    updateImagesUI();
                }
            };
            img.src = canvas.toDataURL('image/jpeg');
        });
    }
});
