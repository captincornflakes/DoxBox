// assets/js/location.js

document.addEventListener('DOMContentLoaded', function () {
    const stateInput = document.getElementById('state');
    const cityInput = document.getElementById('city');

    // Replace with select elements
    const stateSelect = document.createElement('select');
    stateSelect.className = 'form-control';
    stateSelect.id = 'state';
    stateSelect.name = 'state';
    stateSelect.required = false;

    const citySelect = document.createElement('select');
    citySelect.className = 'form-control';
    citySelect.id = 'city';
    citySelect.name = 'city';
    citySelect.required = false;

    stateInput.parentNode.replaceChild(stateSelect, stateInput);
    cityInput.parentNode.replaceChild(citySelect, cityInput);

    // Fetch states and cities
    Promise.all([
        fetch('assets/json/states.json').then(r => r.json()),
        fetch('assets/json/cities.json').then(r => r.json())
    ]).then(([states, cities]) => {
        // Populate states with abbreviation and name
        stateSelect.innerHTML = '<option value="">Select state</option>' +
            states.map(s => `<option value="${s.state}">${s.state} - ${s.name}</option>`).join('');

        // Populate cities based on state
        function updateCities() {
            const selectedState = stateSelect.value;
            const filtered = cities.filter(c => c.state === selectedState);
            citySelect.innerHTML = '<option value="">Select city</option>' +
                filtered.map(c => `<option value="${c.city}">${c.city}</option>`).join('');
        }
        stateSelect.addEventListener('change', updateCities);
        // Initial
        updateCities();
    });
});
