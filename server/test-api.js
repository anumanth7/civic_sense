async function test() {
  try {
    const res = await fetch('http://localhost:5000/api/health');
    const data = await res.json();
    console.log('API HEALTH:', data);

    // Test demo login
    const loginRes = await fetch('http://localhost:5000/api/auth/demo-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'citizen' })
    });
    const loginData = await loginRes.json();
    console.log('DEMO LOGIN CITIZEN:', loginData.user.name, 'Token length:', loginData.token.length);

    // Test extraction
    const extractRes = await fetch('http://localhost:5000/api/complaints/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'There is a big pothole near the bus stop in Thanjavur. It has been there for two weeks and two-wheelers are struggling to cross it.'
      })
    });
    const extractData = await extractRes.json();
    console.log('EXTRACTION CATEGORY:', extractData.data.category);
    console.log('EXTRACTION LOCATION:', extractData.data.locationName);
    console.log('EXTRACTION URGENCY:', extractData.data.urgency);
    console.log('MISSING QUESTIONS COUNT:', extractData.missingQuestions.length);

    // Test list complaints
    const listRes = await fetch('http://localhost:5000/api/complaints', {
      headers: { 'Authorization': `Bearer ${loginData.token}` }
    });
    const listData = await listRes.json();
    console.log('LIST COMPLAINTS COUNT:', listData.complaints.length);
    console.log('FIRST COMPLAINT ID:', listData.complaints[0].id);

    console.log('ALL API TESTS PASSED SUCCESSFULLY!');
  } catch (err) {
    console.error('API Test Error:', err);
    process.exit(1);
  }
}

test();
