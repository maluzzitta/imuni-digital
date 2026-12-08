<?php

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    require __DIR__ . '/hocworks.php';
    exit;
}

header('Location: hocworks.php#contato', true, 301);
