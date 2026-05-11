<?php
require_once 'config.php';
header('Content-Type: application/json');

$inputData = json_decode(file_get_contents('php://input'), true);
$text = isset($inputData['text']) ? trim($inputData['text']) : '';
$language = isset($inputData['language']) ? trim($inputData['language']) : '';

if (empty($text) || empty($language)) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing text or target language.']);
    exit;
}

// Strict Prompt Engineering: Force translation output ONLY
$systemInstruction = "You are an expert, professional API translator. Translate the following text exactly into " . $language . ". Do NOT include conversational filler, quotes, pronunciation guides, or explanations. Only return the raw translated text. If the target language is Arabic or Sorani Kurdish, return the correct script.";

$prompt = $systemInstruction . "\n\nText to translate:\n" . $text;

// Using Gemini 2.5 Flash
$apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' . 'AIzaSyC2gY_vDvLMGtHBywzzlfYAiKB8Gt3gnRA';

$payload = [
    'contents' => [
        [
            'parts' => [
                ['text' => $prompt]
            ]
        ]
    ]
];

$ch = curl_init($apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if (curl_errno($ch)) {
    http_response_code(500);
    echo json_encode(['error' => 'Server connection error.']);
    curl_close($ch);
    exit;
}
curl_close($ch);

$responseData = json_decode($response, true);

if ($httpCode !== 200) {
    http_response_code(500);
    echo json_encode(['error' => 'AI API Error: ' . ($responseData['error']['message'] ?? 'Unknown error')]);
    exit;
}

$generatedText = $responseData['candidates'][0]['content']['parts'][0]['text'] ?? null;

if ($generatedText) {
    echo json_encode(['message' => trim($generatedText)]);
} else {
    http_response_code(500);
    echo json_encode(['error' => 'Could not parse response from AI.']);
}
?>