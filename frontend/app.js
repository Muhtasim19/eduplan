// Test connection to the back end when website loads
window.addEventListener('DOMContentLoaded', () => {
    fetch('http://localhost:5000/api/test')
        .then(response => response.json())
        .then(data => {
            console.log("Success connecting to backend:", data.message);
        })
        .catch(error => {
            console.error("Could not connect to back end server. Make sure it is running!", error);
        });
});

// Quick event listener for your modal/button
document.getElementById('add-event-btn').addEventListener('click', () => {
    alert("This button will open a form to add tasks later!");
});
