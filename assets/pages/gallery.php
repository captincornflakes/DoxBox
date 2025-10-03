
<div class="container mt-5 pb-7" style="padding-bottom:6rem !important;">
        <form id="gallery-filter-form" class="row g-2 mb-4">
                <div class="col-md-2"><input type="text" class="form-control" name="name" placeholder="Name"></div>
                <div class="col-md-2"><input type="text" class="form-control" name="state" placeholder="State"></div>
                <div class="col-md-2"><input type="text" class="form-control" name="city" placeholder="City"></div>
                <div class="col-md-2"><input type="text" class="form-control" name="email" placeholder="Email"></div>
                <div class="col-md-2"><input type="text" class="form-control" name="socials" placeholder="Socials"></div>
        </form>
        <nav id="gallery-pagination" class="my-4 d-flex justify-content-center"></nav>
        <div id="gallery-grid" class="row row-cols-1 row-cols-md-3 g-4"></div>
</div>
<!-- Modal for image preview -->
<div class="modal fade" id="imagePreviewModal" tabindex="-1" aria-hidden="true" data-bs-backdrop="true" data-bs-keyboard="true">
    <div class="modal-dialog modal-dialog-centered" style="max-width:fit-content;">
        <div class="modal-content bg-dark border-0 rounded-3" style="box-shadow: 0 0 20px rgba(0,0,0,0.8);">
            <div class="modal-header border-0 p-2">
                <button type="button" class="btn-close btn-close-white ms-auto" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-2 d-flex align-items-center justify-content-center">
                <img id="imagePreviewModalImg" src="" style="max-width:75vw; max-height:75vh; width:auto; height:auto; object-fit:contain; display:block; margin:auto; border-radius: 8px;" alt="Preview">
            </div>
        </div>
    </div>
</div>

<!-- Modal for gallery card (details, uuid search) -->
<div class="modal fade" id="uuidModal" tabindex="-1" aria-hidden="true" data-bs-backdrop="true" data-bs-keyboard="true">
    <div class="modal-dialog modal-fullscreen">
        <div class="modal-content bg-dark border-0">
            <div class="modal-header bg-dark text-white border-bottom border-secondary">
                <?php if (isset($site_name) && isset($site_slogan)): ?>
                <div class="text-center w-100">
                    <a href="/" class="text-white text-decoration-none">
                        <span class="h4 mb-0 d-block"><?= htmlspecialchars($site_name) ?></span>
                        <span class="small fst-italic"><?= htmlspecialchars($site_slogan) ?></span>
                    </a>
                </div>
                <?php else: ?>
                <h5 class="modal-title">Upload Details</h5>
                <?php endif; ?>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body bg-dark text-white p-4" style="overflow-y: auto; max-height: calc(100vh - 120px);">
                <!-- Card content will be injected here by JS -->
            </div>
        </div>
    </div>
</div>


<template id="gallery-card-template">
    <div class="col">
        <div class="card h-100">
            <img src="" data-full="" class="card-img-top gallery-img" alt="" style="max-height: 200px; object-fit: contain; cursor:pointer;">
            <div class="card-body">
                <h5 class="card-title"></h5>
                <p class="card-text"></p>
            </div>
        </div>
    </div>
</template>


<script src="assets/js/gallery.js"></script>
<script src="assets/js/uuid-modal.js"></script>
