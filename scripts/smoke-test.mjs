import assert from "node:assert/strict";

const base = "http://localhost:3099";

async function main() {
  // 1. Mandatory GET /health endpoint
  const healthRes = await fetch(`${base}/health`);
  assert.equal(healthRes.status, 200);
  const h = await healthRes.json();
  assert.equal(h.problem, 2);
  assert.ok(typeof h.roll_no === "string" && h.roll_no.length > 0);
  assert.ok(typeof h.commit === "string" && h.commit.length > 0);
  console.log("PASS GET /health ->", JSON.stringify(h));

  // 2. All HTML pages return HTTP 200
  for (const route of ["/", "/how-we-decide", "/scenarios", "/compare", "/api-docs"]) {
    const res = await fetch(`${base}${route}`);
    assert.equal(res.status, 200, `Expected 200 for ${route}`);
    console.log(`PASS GET ${route} -> HTTP ${res.status}`);
  }

  // 3. Exact steady math verification against hand-calculated ABES rate card
  const steadyRes = await fetch(`${base}/api/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Steady Check",
      users: 100,
      trafficCurve: Array(24).fill(140), // VM Medium = 200 * 0.70 = 140 req/s -> 1 VM/hr
      storageGB: 100,
      dataOutGB: 50,
      osControlNeeded: false,
      dataOnCampus: false,
      iaasSize: "medium",
    }),
  });
  assert.equal(steadyRes.status, 200);
  const steady = await steadyRes.json();
  assert.equal(steady.elasticity.peakInstances, 1);
  assert.equal(steady.elasticity.slaBreachHoursCount, 0);
  assert.equal(steady.elasticity.overProvisioningWastePct, 0);
  assert.equal(steady.costs.onDemandIaaS.compute, 5760); // 8 * 720
  assert.equal(steady.costs.onDemandIaaS.storage, 200);   // 100 * 2
  assert.equal(steady.costs.onDemandIaaS.transfer, 250);  // 50 * 5
  assert.equal(steady.costs.onDemandIaaS.total, 6210);
  assert.equal(steady.costs.reservedIaaS.compute, 3456);  // 8 * 0.6 * 720
  assert.equal(steady.costs.saas.total, 15000);           // 100 * 150
  assert.equal(steady.costs.onPremise.compute, 9666.67);  // 240000/36 + 3000
  assert.equal(steady.mixedPlan.optimalReservedBase, 1);
  assert.equal(steady.mixedPlan.total, steady.costs.reservedIaaS.total);
  console.log("PASS Steady math check -> onDemand=6210 reserved=3906 saas=15000 onPrem=9666.67");

  // 4. 1-hour scale-up delay SLA breach + Rule S1/D1 check
  const spikeCurve = Array(24).fill(10);
  spikeCurve[10] = 250; // Needs 2 Medium VMs; active is 1 -> BREACH at 10:00
  spikeCurve[11] = 250; // Now 2 active -> OK at 11:00
  const spikeRes = await fetch(`${base}/api/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Spike Check",
      users: 50,
      trafficCurve: spikeCurve,
      storageGB: 10,
      dataOutGB: 10,
      osControlNeeded: true,
      dataOnCampus: true,
      iaasSize: "medium",
    }),
  });
  assert.equal(spikeRes.status, 200);
  const spike = await spikeRes.json();
  assert.equal(spike.elasticity.slaBreachHoursCount, 1);
  assert.equal(spike.elasticity.slaBreaches[0].label, "10:00");
  assert.equal(spike.elasticity.slaBreaches[0].activeInstances, 1);
  assert.equal(spike.elasticity.slaBreaches[0].neededInstances, 2);
  assert.equal(spike.recommendation.serviceModel, "IaaS");
  assert.equal(spike.recommendation.serviceRuleId, "S1");
  assert.equal(spike.recommendation.deploymentModel, "Hybrid");
  assert.equal(spike.recommendation.deploymentRuleId, "D1");
  assert.ok(spike.mixedPlan.total <= spike.costs.onDemandIaaS.total);
  assert.ok(spike.mixedPlan.total <= spike.costs.reservedIaaS.total);
  console.log("PASS 1h delay breach & S1/D1 rules -> breach=10:00, IaaS/Hybrid");

  // 5. Optional AI workload parser endpoint
  const aiRes = await fetch(`${base}/api/parse-workload`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt: "Food delivery startup for 400 users with lunch and dinner spikes, 150 GB storage",
    }),
  });
  assert.equal(aiRes.status, 200);
  const ai = await aiRes.json();
  assert.equal(ai.workload.users, 400);
  assert.equal(ai.workload.storageGB, 150);
  console.log(`PASS POST /api/parse-workload -> source=${ai.source} users=${ai.workload.users} storage=${ai.workload.storageGB}`);

  // 6. Invalid payload returns HTTP 400
  const badRes = await fetch(`${base}/api/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Bad", users: 1 }),
  });
  assert.equal(badRes.status, 400);
  console.log("PASS Validation 400 check");

  // 7. GET /api/scenarios reports databaseConfigured=false gracefully when unset
  const listRes = await fetch(`${base}/api/scenarios`);
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  assert.equal(listJson.databaseConfigured, false);
  console.log("PASS GET /api/scenarios without DB -> databaseConfigured=false");

  // 8. POST /api/scenarios returns clear 503 when DATABASE_URL unset
  const noDbRes = await fetch(`${base}/api/scenarios`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "DB Test",
      users: 10,
      trafficCurve: Array(24).fill(10),
      storageGB: 10,
      dataOutGB: 10,
    }),
  });
  assert.equal(noDbRes.status, 503);
  console.log("PASS POST /api/scenarios without DB -> HTTP 503");

  console.log("\nALL SMOKE & MATH CHECKS PASSED!");
}

main().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
