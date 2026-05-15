import {
  PrismaClient,
  Role,
  SupplierStatus,
  BatchStatus,
  ProductStatus,
  Gender,
} from '../src/generated/client';
import { uuidv7 } from '../src/uuid';

const prisma = new PrismaClient();

async function main() {
  console.info('Seeding…');

  const adminId = uuidv7();
  const doctorId = uuidv7();
  const dispenserId = uuidv7();
  const supplierUserId = uuidv7();
  const patientUserId = uuidv7();

  await prisma.user.createMany({
    data: [
      { id: adminId, email: 'admin@dongy.local', name: 'Platform Admin', status: 'ACTIVE' },
      { id: doctorId, email: 'doctor@clinic.local', name: 'BS. Trần Văn Hòa', status: 'ACTIVE' },
      {
        id: dispenserId,
        email: 'dispenser@clinic.local',
        name: 'Nguyễn Thị Lan',
        status: 'ACTIVE',
      },
      {
        id: supplierUserId,
        email: 'supplier@farm.local',
        name: 'HTX Dược Liệu Hà Giang',
        status: 'ACTIVE',
      },
      { id: patientUserId, email: 'patient@example.local', name: 'Lê Thị Hoa', status: 'ACTIVE' },
    ],
  });

  const clinicId = uuidv7();
  await prisma.clinic.create({
    data: {
      id: clinicId,
      slug: 'phong-kham-mau',
      name: 'Phòng khám Đông Y Mẫu',
      legalName: 'Phòng khám Đông Y Mẫu Co. Ltd.',
      taxId: '0312345678',
      phone: '+84 28 3920 0000',
      province: 'TP. Hồ Chí Minh',
      district: 'Quận 1',
      addressLine: '123 Lê Lợi',
    },
  });

  const supplierId = uuidv7();
  await prisma.supplier.create({
    data: {
      id: supplierId,
      slug: 'htx-ha-giang',
      name: 'HTX Dược Liệu Hà Giang',
      legalName: 'HTX Dược Liệu Hà Giang',
      status: SupplierStatus.ACTIVE,
      gacpCertified: true,
      province: 'Hà Giang',
      addressLine: 'Xã Quản Bạ',
    },
  });

  await prisma.membership.createMany({
    data: [
      { id: uuidv7(), userId: adminId, role: Role.PLATFORM_ADMIN },
      { id: uuidv7(), userId: doctorId, role: Role.DOCTOR, clinicId },
      { id: uuidv7(), userId: doctorId, role: Role.CLINIC_ADMIN, clinicId },
      { id: uuidv7(), userId: dispenserId, role: Role.DISPENSER, clinicId },
      { id: uuidv7(), userId: supplierUserId, role: Role.SUPPLIER, supplierId },
      { id: uuidv7(), userId: patientUserId, role: Role.PATIENT },
    ],
  });

  const farmId = uuidv7();
  await prisma.farm.create({
    data: {
      id: farmId,
      supplierId,
      name: 'Vườn Quản Bạ #3',
      province: 'Hà Giang',
      district: 'Quản Bạ',
      organic: true,
      hectares: 4.5,
    },
  });

  const species = [
    {
      nameVi: 'Cam thảo',
      nameLatin: 'Glycyrrhiza uralensis',
      nameHanViet: 'Cam thảo (甘草)',
      plantPart: 'rễ',
      tcmNature: 'bình',
      tcmFlavor: 'ngọt',
      tcmMeridians: ['tâm', 'phế', 'tỳ', 'vị'],
      indications: 'Điều hòa các vị thuốc, giải độc, bổ tỳ vị.',
      doseMinG: 2,
      doseMaxG: 10,
    },
    {
      nameVi: 'Đương quy',
      nameLatin: 'Angelica sinensis',
      nameHanViet: 'Đương quy (當歸)',
      plantPart: 'rễ',
      tcmNature: 'ấm',
      tcmFlavor: 'ngọt cay',
      tcmMeridians: ['can', 'tâm', 'tỳ'],
      indications: 'Bổ huyết, hoạt huyết, điều kinh, nhuận tràng.',
      doseMinG: 6,
      doseMaxG: 15,
    },
    {
      nameVi: 'Hoàng kỳ',
      nameLatin: 'Astragalus membranaceus',
      nameHanViet: 'Hoàng kỳ (黃芪)',
      plantPart: 'rễ',
      tcmNature: 'ấm',
      tcmFlavor: 'ngọt',
      tcmMeridians: ['phế', 'tỳ'],
      indications: 'Bổ khí, cố biểu, lợi tiểu, thác sang.',
      doseMinG: 9,
      doseMaxG: 30,
    },
    {
      nameVi: 'Bạch truật',
      nameLatin: 'Atractylodes macrocephala',
      nameHanViet: 'Bạch truật (白朮)',
      plantPart: 'thân rễ',
      tcmNature: 'ấm',
      tcmFlavor: 'ngọt đắng',
      tcmMeridians: ['tỳ', 'vị'],
      indications: 'Kiện tỳ, táo thấp, an thai.',
      doseMinG: 6,
      doseMaxG: 12,
    },
  ];

  const speciesIds: Record<string, string> = {};
  for (const sp of species) {
    const id = uuidv7();
    speciesIds[sp.nameVi] = id;
    await prisma.herbSpecies.create({ data: { id, ...sp } });
  }

  const batchId = uuidv7();
  const batchCode = 'VN-HG-25-0001';
  await prisma.herbBatch.create({
    data: {
      id: batchId,
      code: batchCode,
      qrId: `qr_${batchCode.toLowerCase().replace(/-/g, '_')}`,
      supplierId,
      farmId,
      speciesId: speciesIds['Cam thảo']!,
      harvestedAt: new Date('2025-03-15'),
      processedAt: new Date('2025-03-25'),
      processingMethod: 'phơi khô tự nhiên',
      quantityKg: 120,
      unitPriceVnd: 180_000,
      status: BatchStatus.ACTIVE,
    },
  });

  await prisma.labTest.create({
    data: {
      id: uuidv7(),
      batchId,
      kind: 'HEAVY_METALS',
      outcome: 'PASS',
      labName: 'Viện Kiểm nghiệm thuốc TW',
      labAccredit: 'VILAS 047',
      testedAt: new Date('2025-04-01'),
      results: { pb_mg_kg: 0.4, cd_mg_kg: 0.05, as_mg_kg: 0.6, hg_mg_kg: 0.01 },
      documentKey: 'lab/seed/VN-HG-25-0001-heavy.pdf',
      documentSha: 'deadbeef'.repeat(8),
    },
  });

  const productId = uuidv7();
  await prisma.product.create({
    data: {
      id: productId,
      supplierId,
      batchId,
      speciesId: speciesIds['Cam thảo']!,
      title: 'Cam thảo Hà Giang — đợt 03/2025',
      description: 'Cam thảo trồng hữu cơ tại Quản Bạ, Hà Giang. Phơi khô tự nhiên.',
      status: ProductStatus.ACTIVE,
      unit: 'g',
      priceVnd: 200,
      minOrder: 50,
      available: 120_000,
    },
  });

  const patientId = uuidv7();
  await prisma.patient.create({
    data: {
      id: patientId,
      clinicId,
      code: 'PT-0001',
      fullName: 'Phạm Văn Bình',
      gender: Gender.MALE,
      birthYear: 1972,
      phone: '+84 90 1234 567',
    },
  });

  console.info('Done.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
