const { PrismaClient } = require('@prisma/client');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function seedDatabase() {
  try {
    console.log('Starting database seeding...');

    const india = await prisma.country.upsert({
      where: { code: 'IN' },
      update: {},
      create: { name: 'India', code: 'IN' }
    });

    const datasetPath = path.join(__dirname, '../dataset');
    const files = fs.readdirSync(datasetPath).filter(file => file.endsWith('.xls') || file.endsWith('.ods'));

    const statesMap = new Map();
    const districtsMap = new Map();
    const subdistrictsMap = new Map();
    const villagesSet = new Set();

    for (const file of files) {
      console.log(`Processing ${file}...`);
      const filePath = path.join(datasetPath, file);
      const workbook = XLSX.readFile(filePath);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        if (!row || row.length < 8) continue;

        const stateCode = row[0]?.toString().trim();
        const stateName = row[1]?.toString().trim();
        const districtCode = row[2]?.toString().trim();
        const districtName = row[3]?.toString().trim();
        const subDistrictCode = row[4]?.toString().trim();
        const subDistrictName = row[5]?.toString().trim();
        const villageCode = row[6]?.toString().trim();
        const villageName = row[7]?.toString().trim();

        if (!stateCode || !stateName || !districtCode || !districtName) continue;
        if (!subDistrictCode || !subDistrictName || !villageCode || !villageName) continue;
        if (subDistrictCode === '00000' || villageCode === '000000') continue;

        const stateKey = stateCode;
        if (!statesMap.has(stateKey)) {
          statesMap.set(stateKey, { code: stateCode, name: stateName });
        }

        const districtKey = `${stateCode}-${districtCode}`;
        if (!districtsMap.has(districtKey)) {
          districtsMap.set(districtKey, {
            code: districtKey,
            name: districtName,
            stateCode: stateCode
          });
        }

        const subDistrictKey = `${stateCode}-${districtCode}-${subDistrictCode}`;
        if (!subdistrictsMap.has(subDistrictKey)) {
          subdistrictsMap.set(subDistrictKey, {
            code: subDistrictKey,
            name: subDistrictName,
            districtCode: `${stateCode}-${districtCode}`
          });
        }

        villagesSet.add(JSON.stringify({
          code: `${stateCode}-${districtCode}-${subDistrictCode}-${villageCode}`,
          name: villageName,
          subDistrictCode: `${stateCode}-${districtCode}-${subDistrictCode}`
        }));
      }
    }

    const stateInserts = [];
    for (const [, state] of statesMap) {
      stateInserts.push(
        prisma.state.upsert({
          where: { code: state.code },
          update: { name: state.name },
          create: {
            code: state.code,
            name: state.name,
            countryId: india.id
          }
        })
      );
    }
    await prisma.$transaction(stateInserts);
    console.log('Inserted states');

    const states = await prisma.state.findMany();
    const stateCodeToId = new Map(states.map(s => [s.code, s.id]));

    const districtInserts = [];
    for (const [, district] of districtsMap) {
      const stateId = stateCodeToId.get(district.stateCode);
      if (stateId) {
        districtInserts.push(
          prisma.district.upsert({
            where: { code: district.code },
            update: { name: district.name },
            create: {
              code: district.code,
              name: district.name,
              stateId: stateId
            }
          })
        );
      }
    }

    const districtBatchSize = 500;
    for (let i = 0; i < districtInserts.length; i += districtBatchSize) {
      const batch = districtInserts.slice(i, i + districtBatchSize);
      await prisma.$transaction(batch);
      console.log(`Inserted district batch ${Math.floor(i / districtBatchSize) + 1}`);
    }
    console.log('Inserted districts');

    const districts = await prisma.district.findMany();
    const districtCodeToId = new Map(districts.map(d => [d.code, d.id]));

    const subDistrictInserts = [];
    for (const [, sd] of subdistrictsMap) {
      const districtId = districtCodeToId.get(sd.districtCode);
      if (districtId && sd.name && sd.code) {
        subDistrictInserts.push(
          prisma.subDistrict.upsert({
            where: { code: sd.code },
            update: { name: sd.name },
            create: {
              code: sd.code,
              name: sd.name,
              districtId: districtId
            }
          })
        );
      }
    }

    const subBatchSize = 500;
    for (let i = 0; i < subDistrictInserts.length; i += subBatchSize) {
      const batch = subDistrictInserts.slice(i, i + subBatchSize);
      await prisma.$transaction(batch);
      console.log(`Inserted subdistrict batch ${Math.floor(i / subBatchSize) + 1}`);
    }
    console.log('Inserted subdistricts');

    const subDistricts = await prisma.subDistrict.findMany();
    const subDistrictCodeToRecord = new Map(subDistricts.map(sd => [sd.code, { id: sd.id, districtId: sd.districtId }]));

    const villageInserts = [];
    for (const villageStr of villagesSet) {
      const v = JSON.parse(villageStr);
      const subDistrictRecord = subDistrictCodeToRecord.get(v.subDistrictCode);
      if (subDistrictRecord && v.name && v.code) {
        villageInserts.push({
          code: v.code,
          name: v.name,
          districtId: subDistrictRecord.districtId,
          subDistrictId: subDistrictRecord.id
        });
      }
    }

    const villageBatchSize = 1000;
    for (let i = 0; i < villageInserts.length; i += villageBatchSize) {
      const batch = villageInserts.slice(i, i + villageBatchSize);
      await prisma.village.createMany({
        data: batch,
        skipDuplicates: true
      });
      console.log(`Inserted village batch ${Math.floor(i / villageBatchSize) + 1}`);
    }

    console.log('Database seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedDatabase();