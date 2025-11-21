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

async function loadStudents(){
  const res = await fetch('/api/students');
  const data = await res.json();
  const tbody = document.querySelector('#studentsTable tbody');
  tbody.innerHTML = '';
  data.forEach(s => {
    const tr = document.createElement('tr');

    const imgTd = document.createElement('td');
    const img = document.createElement('img');
    img.src = `/api/students/${s.id}/photo`;
    imgTd.appendChild(img);
    tr.appendChild(imgTd);

    const idTd = document.createElement('td'); idTd.textContent = s.idno || '';
    const nameTd = document.createElement('td'); nameTd.textContent = `${s.lastname || ''}, ${s.firstname || ''}`;
    const courseTd = document.createElement('td'); courseTd.textContent = s.course || '';
    const lvlTd = document.createElement('td'); lvlTd.textContent = s.level || '';
    tr.appendChild(idTd); tr.appendChild(nameTd); tr.appendChild(courseTd); tr.appendChild(lvlTd);

    const actionTd = document.createElement('td');
    const editBtn = document.createElement('button');
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => editStudent(s.id));
    actionTd.appendChild(editBtn);

    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteStudent(s.id));
    actionTd.appendChild(deleteBtn);
    tr.appendChild(actionTd);

    tbody.appendChild(tr);
  });
}

async function deleteStudent(id) {
  if (!confirm('Are you sure you want to delete this student?')) return;
  const res = await fetch(`/api/students/${id}`, { method: 'DELETE' });
  if (res.ok) { alert('Deleted'); loadStudents(); }
  else { const err = await res.json().catch(()=>({error:'unknown'})); alert('Delete failed: '+(err.error||JSON.stringify(err))); }
}

async function editStudent(id){
  const res = await fetch(`/api/students/${id}`);
  if (!res.ok) { alert('Student not found'); return; }
  const s = await res.json();
  document.getElementById('idno').value = s.idno;
  document.getElementById('lastname').value = s.lastname;
  document.getElementById('firstname').value = s.firstname;
  document.getElementById('course').value = s.course;
  document.getElementById('level').value = s.level;
  previewImg.src = `/api/students/${id}/photo`;
  previewImg.style.display = 'block';
  retakeBtn.style.display = '';
  currentDataUrl = null;

  saveBtn.textContent = 'Update';
  saveBtn.onclick = async () => {
    const payload = {
      idno: document.getElementById('idno').value.trim(),
      lastname: document.getElementById('lastname').value.trim(),
      firstname: document.getElementById('firstname').value.trim(),
      course: document.getElementById('course').value.trim(),
      level: document.getElementById('level').value.trim(),
      image: currentDataUrl
    };
    const updateRes = await fetch(`/api/students/${id}`, {
      method: 'PUT',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    });
    if (updateRes.ok) {
      alert('Updated');
      saveBtn.textContent = 'Save';
      saveBtn.onclick = saveStudent;
      document.getElementById('idno').value='';
      document.getElementById('lastname').value='';
      document.getElementById('firstname').value='';
      document.getElementById('course').value='';
      document.getElementById('level').value='';
      previewImg.src=''; retakeBtn.style.display='none'; currentDataUrl=null;
      loadStudents();
    } else {
      const err = await updateRes.json().catch(()=>({error:'unknown'}));
      alert('Update failed: '+(err.error||JSON.stringify(err)));
    }
  };
}

async function saveStudent(){
  const payload = {
    idno: document.getElementById('idno').value.trim(),
    lastname: document.getElementById('lastname').value.trim(),
    firstname: document.getElementById('firstname').value.trim(),
    course: document.getElementById('course').value.trim(),
    level: document.getElementById('level').value.trim(),
    image: currentDataUrl
  };
  if (!payload.idno || !payload.lastname || !payload.firstname){ alert('Please fill ID, lastname and firstname'); return; }
  const res = await fetch('/api/students', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify(payload)
  });
  if (res.status===201){
    document.getElementById('idno').value='';
    document.getElementById('lastname').value='';
    document.getElementById('firstname').value='';
    document.getElementById('course').value='';
    document.getElementById('level').value='';
    currentDataUrl=null; previewImg.src=''; retakeBtn.style.display='none';
    loadStudents(); alert('Saved');
  } else {
    const err = await res.json().catch(()=>({error:'unknown'}));
    alert('Save failed: '+(err.error||JSON.stringify(err)));
  }
}

saveBtn.onclick = saveStudent;
startCamera();
loadStudents();
