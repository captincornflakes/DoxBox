<?php

// Site-wide settings
$site_name = 'doxbox';
$site_slogan = 'Your source for public images';

$site_mode = 'live'; // Options: 'live', 'maintenance'
$block_access = false;

$allow_login = true; // Set to false to disable all logins
$allow_register = true; // Set to false to disable new user registrations

$max_upload_size = 5 * 1024 * 1024; // 5 MB
$allowed_types = ['jpg', 'jpeg', 'png', 'gif'];

$reputation_settings = [
	'verified' => 100,
	'upload' => 2,
	'review' => 2,
	'positive_review' => 5,
	'negative_review' => 10,
	'points_needed_to_upload' => 75
];
$gallery_per_page = 9; // Number of records per gallery page

$require_review = true; // Set to true to require admin review for new uploads
$downvote_restriction = false; // Remove post if downvoted below negative_review points
$negative_review_point_limit = -30; // Number of negative points before content is removed

$review_record_approve_limit = 3; // Number of approves needed to auto-approve content
$review_record_deny_limit = 3; // Number of denies needed to auto-deny
$approve_score = 200;
$decline_score = -200;
$reviews_required_to_upload = 3; // Number of reviews a user must complete before being allowed to upload

$require_review_for_uploads = true; // Require review for new uploads
$require_review_for_uploads_amount = 3; // Number of reviews needed to upload

$reputation_auto_approved = false; // Auto-approve uploads from high-reputation users
$reputation_auto_approved_amount = 5; // reputation needed to auto-approve uploads
