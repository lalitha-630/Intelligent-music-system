document.addEventListener('DOMContentLoaded', () => {
    const languageSelect = document.getElementById('language');
    const imageContainer = document.getElementById('imageContainer');
    const capturedImage = document.getElementById('capturedImage');
    const submitButton = document.getElementById('submitButton');
    const errorMessage = document.getElementById('errorMessage');
    const cameraContainer = document.getElementById('cameraContainer');
    const video = document.getElementById('cameraVideo');
    const canvas = document.getElementById('canvas');
    const audioPlayer = document.getElementById('audioPlayer');
    const localSongList = document.getElementById('localSongList');
    const musicPlayerContainer = document.querySelector('.music-player-container');
    let stream;

    const checkFields = () => {
        submitButton.disabled = !(languageSelect.value && capturedImage.src);
        errorMessage.style.display = submitButton.disabled ? 'block' : 'none';
    };

    const takePicture = () => {
        const context = canvas.getContext('2d');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        capturedImage.src = dataUrl;
        imageContainer.style.display = 'block';
        checkFields();
        stream.getTracks().forEach(track => track.stop());
        cameraContainer.style.display = 'none';
    };

    document.getElementById('captureButton').addEventListener('click', async () => {
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true });
            cameraContainer.style.display = 'block';
            video.srcObject = stream;
        } catch (error) {
            console.error('Error accessing camera:', error);
        }
    });

    document.getElementById('captureImageButton').addEventListener('click', takePicture);

    document.getElementById('submitButton').addEventListener('click', async () => {
        if (!languageSelect.value || !capturedImage.src) {
            errorMessage.style.display = 'block';
            return;
        }

        canvas.toBlob(async (blob) => {
            const formData = new FormData();
            formData.append('image', blob);
            formData.append('language', languageSelect.value);

            try {
                const response = await fetch('/detect_emotion/', { method: 'POST', body: formData });
                const data = await response.json();
                document.getElementById('detectedEmotion').textContent = `Detected Emotion: ${data.emotion}`;
                document.getElementById('detectedEmotion').style.display = 'block';

                if (data.path.length) {
                    localSongList.innerHTML = data.path
                        .map(song => `<button class='btn btn-secondary mt-2' onclick='playLocalSong("${song}")'>${song.split('/').pop()}</button>`)
                        .join('');
                    musicPlayerContainer.style.display = 'block';
                } else {
                    alert('No songs found for this emotion and language.');
                }
            } catch (error) {
                console.error('Error:', error);
            }
        }, 'image/jpeg');
    });

    window.playLocalSong = (song) => {
        audioPlayer.src = song;
        audioPlayer.play();
    };

    languageSelect.addEventListener('change', checkFields);
});
