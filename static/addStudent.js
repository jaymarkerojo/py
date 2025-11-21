const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const previewImg = document.getElementById('previewImg');
const captureBtn = document.getElementById('captureBtn');
const retakeBtn = document.getElementById('retakeBtn');
const saveBtn = document.getElementById('saveBtn');
let currentDataUrl = null;

async function startCamera(){
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
    video.srcObject = stream;
  } catch (e) {
    console.error('Camera error', e);
    alert('Could not access camera.');
  }
}

function capture(){
  canvas.width = 320;
  canvas.height = 240;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  currentDataUrl = canvas.toDataURL('image/png');
  previewImg.src = currentDataUrl;
  previewImg.style.display = 'block';
  retakeBtn.style.display = '';
}

captureBtn.addEventListener('click', capture);
retakeBtn.addEventListener('click', () => {
  currentDataUrl = null;
  previewImg.src = '';
  retakeBtn.style.display = 'none';
});

async function saveStudent(){
  const payload = {
    idno: document.getElementById('idno').value.trim(),
    lastname: document.getElementById('lastname').value.trim(),
    firstname: document.getElementById('firstname').value.trim(),
    course: document.getElementById('course').value.trim(),
    level: document.getElementById('level').value.trim(),
    image: currentDataUrl
  };
  if (!payload.idno || !payload.lastname || !payload.firstname){
    alert('Please fill ID, lastname and firstname');
    return;
  }
  const res = await fetch('/api/students', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify(payload)
  });
  if (res.status===201){
    alert('Saved successfully!');
    document.getElementById('idno').value='';
    document.getElementById('lastname').value='';
    document.getElementById('firstname').value='';
    document.getElementById('course').value='';
    document.getElementById('level').value='';
    currentDataUrl=null; previewImg.src=''; retakeBtn.style.display='none';
  } else {
    const err = await res.json().catch(()=>({error:'unknown'}));
    alert('Save failed: '+(err.error||JSON.stringify(err)));
  }
}

saveBtn.onclick = saveStudent;
startCamera();
