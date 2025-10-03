let reviewQuestions = [];

function fetchReviewQuestions() {
    return fetch('/assets/json/review_questions.json')
        .then(r => r.json())
        .then(data => {
            reviewQuestions = data.filter(q => q.active);
            console.log('Loaded reviewQuestions:', reviewQuestions);
        });
}

function fetchNextReview() {
    console.log('Calling fetchNextReview, reviewQuestions:', reviewQuestions);
    document.getElementById('review-loading').style.display = '';
    document.getElementById('review-card').style.display = 'none';
    document.getElementById('review-actions').style.display = 'none';
    document.getElementById('review-message').innerText = '';
    fetch('/assets/php/get_pending_uploads.php')
        .then(r => r.json())
        .then(data => {
            document.getElementById('review-loading').style.display = 'none';
            if (!data.uploads || !data.uploads.length) {
                document.getElementById('review-message').innerText = 'No uploads to review.';
                return;
            }
            const upload = data.uploads[0];
            // Side by side layout using Bootstrap row/cols
            let html = `<div class='row g-4'>`;
            // Profile card (left)
            html += `<div class='col-md-6'><div class='card bg-secondary text-light h-100'><div class='card-body'>`;
            html += `<h4 class='card-title mb-3'>${upload.name || 'No Name'}</h4>`;
            html += `<div class='mb-2'><b>City:</b> ${upload.city || ''} <b>State:</b> ${upload.state || ''}</div>`;
            html += `<div class='mb-2'><b>Email:</b> ${upload.email || ''}</div>`;
            html += `<div class='mb-2'><b>Date:</b> ${upload.date || ''}</div>`;
            html += `<div class='mb-2'><b>Notes:</b> ${upload.notes || ''}</div>`;
            if (upload.images && upload.images.length) {
                html += `<div class='mb-2'><b>Images:</b><br>`;
                upload.images.forEach(img => {
                    html += `<img src='/uploads/${img}' alt='' class='img-thumbnail m-1' style='max-width:120px;max-height:120px;'>`;
                });
                html += `</div>`;
            }
            if (upload.socials && upload.socials.length) {
                html += `<div class='mb-2'><b>Socials:</b> ${upload.socials.map(s=>`<span class='badge bg-info text-dark me-1'>${s}</span>`).join('')}</div>`;
            }
            html += `</div></div></div>`;
            // Questions card (right)
            if (Array.isArray(reviewQuestions) && reviewQuestions.length) {
                // Shuffle questions array (Fisher-Yates)
                let randomizedQuestions = reviewQuestions.slice();
                for (let i = randomizedQuestions.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [randomizedQuestions[i], randomizedQuestions[j]] = [randomizedQuestions[j], randomizedQuestions[i]];
                }
                html += `<div class='col-md-6'><div class='card bg-light text-dark h-100'><div class='card-body'>`;
                html += `<form id='review-questions' class='mt-2'>`;
                randomizedQuestions.forEach((q, idx) => {
                    html += `<div class='mb-3'>`;
                    html += `<label class='form-label d-block mb-1'>${q.question}</label>`;
                    html += `<div class='form-check form-check-inline'>`;
                    html += `<input class='form-check-input' type='radio' name='q${idx}' id='q${idx}_yes' value='${q.score}' required>`;
                    html += `<label class='form-check-label' for='q${idx}_yes'>Yes</label>`;
                    html += `</div>`;
                    html += `<div class='form-check form-check-inline'>`;
                    html += `<input class='form-check-input' type='radio' name='q${idx}' id='q${idx}_no' value='0' required>`;
                    html += `<label class='form-check-label' for='q${idx}_no'>No</label>`;
                    html += `</div>`;
                    html += `</div>`;
                });
                html += `<div id='review-warning' class='text-danger mb-2' style='display:none;'></div>`;
                html += `<div class='text-center mt-3'><button type='button' class='btn btn-primary' onclick='submitReviewFromQuestions()'>Submit Review</button></div>`;
                html += `</form>`;
                html += `</div></div></div>`;
            }
            html += `</div>`; // end row
            document.getElementById('review-card').innerHTML = html;
            document.getElementById('review-card').style.display = '';
            document.getElementById('review-actions').style.display = 'none';
        });
}

function submitReviewFromQuestions() {
    // All questions required: check that every question has a Yes or No selected
    const form = document.getElementById('review-questions');
    const totalQuestions = form ? form.querySelectorAll('.form-check-input[type="radio"][id$="_yes"]').length : 0;
    let allAnswered = true;
    let score = 0;
    for (let i = 0; i < totalQuestions; i++) {
        const yes = document.getElementById('q' + i + '_yes');
        const no = document.getElementById('q' + i + '_no');
        if (!(yes.checked || no.checked)) {
            allAnswered = false;
            break;
        }
        if (yes.checked) score += parseInt(yes.value, 10);
        // No is always 0
    }
    const warning = document.getElementById('review-warning');
    if (!allAnswered) {
        if (warning) {
            warning.innerText = 'Please answer all questions before submitting.';
            warning.style.display = '';
        }
        return;
    } else if (warning) {
        warning.style.display = 'none';
    }
    submitReview(score);
}
function submitReview(score) {
    document.getElementById('review-actions').style.display = 'none';
    document.getElementById('review-message').innerText = 'Submitting review...';
    fetch('/assets/php/get_pending_uploads.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: 'score=' + encodeURIComponent(score)
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            document.getElementById('review-message').innerText = 'Review submitted!';
            setTimeout(fetchNextReview, 1200);
        } else {
            document.getElementById('review-message').innerText = data.error || 'Error submitting review.';
        }
    });
}

document.addEventListener('DOMContentLoaded', function() {
    fetchReviewQuestions().then(fetchNextReview);
});

