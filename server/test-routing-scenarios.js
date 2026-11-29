/**
 * CivicVoice - 6 Core Story Routing Scenarios Verification Test
 */

const BASE_URL = 'http://localhost:5000';

async function testAllScenarios() {
  console.log('===============================================================');
  console.log('CIVICVOICE — 6 CORE STORY ROUTING & AUTHORITY VERIFICATION TEST');
  console.log('===============================================================\n');

  try {
    // 0. Test Authorities Directory API
    console.log('[Test 0] Fetching Verified Authority Directory from API');
    const authRes = await fetch(`${BASE_URL}/api/authorities`);
    const authData = await authRes.json();
    console.log(`✓ Loaded ${authData.authorities.length} Verified Authorities from Directory:`);
    authData.authorities.forEach(a => {
      console.log(`   • [${a.classification}${a.isNgo ? ' (NGO)' : ''}] ${a.name} — Helpline: ${a.helplinePhone} (${a.districts.join(', ')})`);
    });

    // SCENARIO 1: Road Problem in Thanjavur
    console.log('\n---------------------------------------------------------------');
    console.log('[Scenario 1] Road Problem in Thanjavur');
    const s1Story = 'There is a huge pothole near our bus stand in Thanjavur. Two-wheelers are struggling to cross it.';
    console.log(`Story: "${s1Story}"`);
    const r1 = await fetch(`${BASE_URL}/api/complaints/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: s1Story })
    }).then(r => r.json());

    console.log(`✓ Category Extracted: ${r1.data.category}`);
    console.log(`✓ Subcategory: ${r1.data.subcategory}`);
    console.log(`✓ City/District: ${r1.data.city} (${r1.data.district})`);
    console.log(`✓ Landmark: ${r1.data.streetOrLandmark}`);
    console.log(`✓ Recommended Authority: ${r1.data.recommendedAuthority.name} (${r1.data.recommendedAuthority.classification})`);
    console.log(`✓ Official Website: ${r1.data.recommendedAuthority.officialWebsite}`);
    console.log(`✓ Direct Complaint Portal: ${r1.data.recommendedAuthority.complaintPortalUrl}`);
    console.log(`✓ Why Selected: "${r1.data.whyAppropriate}"`);
    if (r1.data.recommendedAuthority.name.includes('Thanjavur')) {
      console.log('>>> SCENARIO 1 PASSED: Correctly routed to Thanjavur Municipal Corporation.');
    } else {
      throw new Error('Scenario 1 routing mismatch: ' + r1.data.recommendedAuthority.name);
    }

    // SCENARIO 2: Drainage Overflow in Chennai
    console.log('\n---------------------------------------------------------------');
    console.log('[Scenario 2] Drainage Overflow in Chennai');
    const s2Story = 'Drainage water is overflowing in our street in Chennai and it has a terrible smell.';
    console.log(`Story: "${s2Story}"`);
    const r2 = await fetch(`${BASE_URL}/api/complaints/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: s2Story })
    }).then(r => r.json());

    console.log(`✓ Category Extracted: ${r2.data.category}`);
    console.log(`✓ Subcategory: ${r2.data.subcategory}`);
    console.log(`✓ City/District: ${r2.data.city} (${r2.data.district})`);
    console.log(`✓ Recommended Authority: ${r2.data.recommendedAuthority.name} (${r2.data.recommendedAuthority.classification})`);
    console.log(`✓ Direct Complaint Portal: ${r2.data.recommendedAuthority.complaintPortalUrl}`);
    console.log(`✓ Helpline: ${r2.data.recommendedAuthority.helplinePhone}`);
    console.log(`✓ Why Selected: "${r2.data.whyAppropriate}"`);
    if (r2.data.recommendedAuthority.id === 'auth-cmwssb') {
      console.log('>>> SCENARIO 2 PASSED: Correctly routed to Chennai Metro Water & Sewerage Board (CMWSSB).');
    } else {
      throw new Error('Scenario 2 routing mismatch: ' + r2.data.recommendedAuthority.name);
    }

    // SCENARIO 3: Injured Animal in Chennai
    console.log('\n---------------------------------------------------------------');
    console.log('[Scenario 3] Injured Stray Animal in Chennai');
    const s3Story = 'A dog has been injured near our apartment in Chennai and cannot walk.';
    console.log(`Story: "${s3Story}"`);
    const r3 = await fetch(`${BASE_URL}/api/complaints/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: s3Story })
    }).then(r => r.json());

    console.log(`✓ Category Extracted: ${r3.data.category}`);
    console.log(`✓ Subcategory: ${r3.data.subcategory}`);
    console.log(`✓ Recommended Authority: ${r3.data.recommendedAuthority.name}`);
    console.log(`✓ Organisation Type: ${r3.data.recommendedAuthority.classification} | isNgo: ${r3.data.recommendedAuthority.isNgo}`);
    console.log(`✓ Rescue Hotline: ${r3.data.recommendedAuthority.helplinePhone}`);
    console.log(`✓ Why Selected: "${r3.data.whyAppropriate}"`);
    if (r3.data.recommendedAuthority.isNgo && r3.data.recommendedAuthority.id === 'auth-bluecross') {
      console.log('>>> SCENARIO 3 PASSED: Correctly identified Blue Cross of India as an accredited NGO distinct from municipal govt.');
    } else {
      throw new Error('Scenario 3 routing mismatch');
    }

    // SCENARIO 4: Electrical Wire Hazard (Fallen Wire)
    console.log('\n---------------------------------------------------------------');
    console.log('[Scenario 4] Fallen Electrical Wire Hazard');
    const s4Story = 'An electric wire has fallen on the road near our school in Chennai.';
    console.log(`Story: "${s4Story}"`);
    const r4 = await fetch(`${BASE_URL}/api/complaints/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: s4Story })
    }).then(r => r.json());

    console.log(`✓ Category Extracted: ${r4.data.category}`);
    console.log(`✓ Subcategory: ${r4.data.subcategory}`);
    console.log(`✓ Urgency Level: ${r4.data.urgency}`);
    console.log(`✓ Recommended Authority: ${r4.data.recommendedAuthority.name}`);
    console.log(`✓ Minnagam Emergency Helpline: ${r4.data.recommendedAuthority.helplinePhone}`);
    console.log(`✓ CRITICAL SAFETY WARNING: "${r4.data.safetyWarning}"`);
    console.log(`✓ Why Selected: "${r4.data.whyAppropriate}"`);
    if (r4.data.recommendedAuthority.id === 'auth-tangedco' && r4.data.safetyWarning) {
      console.log('>>> SCENARIO 4 PASSED: Correctly routed to TANGEDCO with emergency safety warning.');
    } else {
      throw new Error('Scenario 4 routing or safety warning missing');
    }

    // SCENARIO 5: Garbage Accumulation
    console.log('\n---------------------------------------------------------------');
    console.log('[Scenario 5] Garbage Accumulation in Street');
    const s5Story = 'Garbage has not been collected from our street in Chennai for five days.';
    console.log(`Story: "${s5Story}"`);
    const r5 = await fetch(`${BASE_URL}/api/complaints/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: s5Story })
    }).then(r => r.json());

    console.log(`✓ Category Extracted: ${r5.data.category}`);
    console.log(`✓ Subcategory: ${r5.data.subcategory}`);
    console.log(`✓ Duration Detected: ${r5.data.duration}`);
    console.log(`✓ Recommended Authority: ${r5.data.recommendedAuthority.name}`);
    console.log(`✓ Direct Complaint Portal: ${r5.data.recommendedAuthority.complaintPortalUrl}`);
    console.log(`✓ Helpline: ${r5.data.recommendedAuthority.helplinePhone}`);
    console.log(`✓ Why Selected: "${r5.data.whyAppropriate}"`);
    if (r5.data.recommendedAuthority.id === 'auth-gcc') {
      console.log('>>> SCENARIO 5 PASSED: Correctly routed to Greater Chennai Corporation sanitation.');
    } else {
      throw new Error('Scenario 5 routing mismatch');
    }

    // SCENARIO 6: Incomplete Story (Missing Location)
    console.log('\n---------------------------------------------------------------');
    console.log('[Scenario 6] Incomplete Story (Missing City / Jurisdiction)');
    const s6Story = 'There is a huge pothole near our bus stand. Two-wheelers are struggling to cross it.';
    console.log(`Story: "${s6Story}" (no city specified)`);
    const r6 = await fetch(`${BASE_URL}/api/complaints/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: s6Story })
    }).then(r => r.json());

    console.log(`✓ hasMissingRequiredInfo: ${r6.hasMissingRequiredInfo}`);
    console.log(`✓ Number of Questions: ${r6.missingQuestions.length}`);
    console.log(`✓ Required Question: "${r6.missingQuestions[0].question}"`);
    if (r6.hasMissingRequiredInfo && r6.missingQuestions.some(q => q.field === 'city' && q.required)) {
      console.log('>>> SCENARIO 6 PASSED: Did not guess jurisdiction; asked citizen for city/district.');
    } else {
      throw new Error('Scenario 6 failed to detect missing location jurisdiction');
    }

    console.log('\n===============================================================');
    console.log('🎉 ALL 6 SCENARIOS AND AUTHORITY ROUTING PASSED VERIFICATION!');
    console.log('===============================================================\n');

  } catch (err) {
    console.error('Test Failed:', err);
    process.exit(1);
  }
}

testAllScenarios();
