import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed do Amigão Pet...');

  // 1. Admin Master & Conta de Demonstração Cliente
  const adminPasswordHash = await bcrypt.hash('AmigaoAdmin#2026', 10);
  const customerPasswordHash = await bcrypt.hash('Cliente@2026', 10);

  await prisma.user.upsert({
    where: { email: 'admin@amigaopet.com.br' },
    update: {},
    create: {
      name: 'Administrador Master',
      email: 'admin@amigaopet.com.br',
      phone: '11999990001',
      passwordHash: adminPasswordHash,
      role: 'ADMIN_MASTER',
      permissions: [
        'manage_products',
        'manage_appointments',
        'manage_blog',
        'manage_users',
        'manage_chatbot',
        'view_leads',
      ],
      isActive: true,
    },
  });

  const demoCustomer = await prisma.user.upsert({
    where: { email: 'cliente@amigaopet.com.br' },
    update: {},
    create: {
      name: 'Maria Clara Oliveira',
      email: 'cliente@amigaopet.com.br',
      phone: '11988887777',
      passwordHash: customerPasswordHash,
      role: 'CUSTOMER',
      permissions: [],
      isActive: true,
    },
  });

  // 2. Pets de exemplo para o cliente demo
  const existingPets = await prisma.pet.count({ where: { ownerId: demoCustomer.id } });
  if (existingPets === 0) {
    await prisma.pet.createMany({
      data: [
        {
          ownerId: demoCustomer.id,
          name: 'Thor',
          species: 'Cães',
          breed: 'Golden Retriever',
          size: 'G',
          weightKg: 31.5,
          ageYears: 4,
          notes: 'Gosta de banho com água morna e petiscos naturais.',
        },
        {
          ownerId: demoCustomer.id,
          name: 'Mia',
          species: 'Gatos',
          breed: 'Siamês',
          size: 'P',
          weightKg: 3.8,
          ageYears: 2,
          notes: 'Sensível a barulhos altos.',
        },
      ],
    });
  }

  // 3. Produtos Modelo (Organizados por Tipo de Produto + Marcadores por Animal)
  const products = [
    {
      slug: 'racao-natural-caes-adultos-15kg',
      name: 'Ração Natural Premium Cães Adultos 15kg (Modelo)',
      description: 'Fórmula equilibrada com proteínas selecionadas, prebióticos e ômega 3 e 6 para pelagem macia. Produto demonstrativo — não está à venda.',
      category: 'Rações & Nutrição',
      animalTags: ['Cães'],
      price: 189.9,
      stock: 25,
      imageUrl: 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=600&q=80',
      featured: true,
    },
    {
      slug: 'racao-gatos-castrados-salmao-7kg',
      name: 'Ração Gatos Castrados Sabor Salmão 7,5kg (Modelo)',
      description: 'Controle do pH urinário e auxílio na redução de bolas de pelo. Produto demonstrativo — não está à venda.',
      category: 'Rações & Nutrição',
      animalTags: ['Gatos'],
      price: 149.5,
      stock: 18,
      imageUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=600&q=80',
      featured: true,
    },
    {
      slug: 'mix-sementes-aves-ornamentais-1kg',
      name: 'Mix Nutritivo de Sementes para Aves 1kg (Modelo)',
      description: 'Blend limpo de painço, alpiste e girassol miúdo ideal para calopsitas, periquitos e pássaros ornamentais. Produto demonstrativo.',
      category: 'Rações & Nutrição',
      animalTags: ['Aves'],
      price: 28.9,
      stock: 40,
      imageUrl: 'https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=600&q=80',
      featured: false,
    },
    {
      slug: 'shampoo-botanico-camomila-500ml',
      name: 'Shampoo Botânico Suave Camomila & Aveia 500ml (Modelo)',
      description: 'Limpeza delicada para peles sensíveis, pH balanceado para cães e gatos. Produto demonstrativo — sem entrega física.',
      category: 'Banho & Higiene',
      animalTags: ['Cães', 'Gatos'],
      price: 44.9,
      stock: 30,
      imageUrl: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=600&q=80',
      featured: true,
    },
    {
      slug: 'tapete-higienico-super-absorvente-30un',
      name: 'Tapete Higiênico Super Absorvente 30 un. (Modelo)',
      description: 'Barreiras antivazamento e atrativo natural para cães de pequeno e médio porte. Produto demonstrativo.',
      category: 'Banho & Higiene',
      animalTags: ['Cães'],
      price: 69.9,
      stock: 22,
      imageUrl: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=600&q=80',
      featured: false,
    },
    {
      slug: 'antiparasitario-protecao-ampla-modelo',
      name: 'Antiparasitário Proteção Mensal 10–25kg (Modelo)',
      description: 'Simulação de item farmacêutico veterinário contra pulgas e carrapatos. Consulte sempre um médico-veterinário. Produto demonstrativo.',
      category: 'Medicamentos & Saúde',
      animalTags: ['Cães', 'Gatos'],
      price: 94.0,
      stock: 15,
      imageUrl: 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=600&q=80',
      featured: false,
    },
    {
      slug: 'suplemento-vitaminico-rural-equinos-bovinos',
      name: 'Suplemento Mineral e Vitamínico Rural 5kg (Modelo)',
      description: 'Suplementação para manutenção nutricional de equinos, bovinos e caprinos em criação. Item demonstrativo — não comercializado.',
      category: 'Linha Criação & Rural',
      animalTags: ['Animais de Criação'],
      price: 135.0,
      stock: 12,
      imageUrl: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=600&q=80',
      featured: true,
    },
    {
      slug: 'racao-crescimento-aves-criacao-20kg',
      name: 'Ração Balanceada Aves de Criação 20kg (Modelo)',
      description: 'Nutrição completa para galinhas poedeiras e aves de quintal/sítio. Item demonstrativo — loja modelo.',
      category: 'Linha Criação & Rural',
      animalTags: ['Animais de Criação', 'Aves'],
      price: 112.0,
      stock: 16,
      imageUrl: 'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=600&q=80',
      featured: false,
    },
    {
      slug: 'arranhador-torre-sisal-gatos',
      name: 'Arranhador Torre de Sisal com Bola (Modelo)',
      description: 'Enriquecimento ambiental para gatos aliviarem o estresse e preservarem móveis. Produto demonstrativo.',
      category: 'Brinquedos',
      animalTags: ['Gatos'],
      price: 129.9,
      stock: 10,
      imageUrl: 'https://images.unsplash.com/photo-1545249390-6bdfa286032f?auto=format&fit=crop&w=600&q=80',
      featured: false,
    },
    {
      slug: 'mordedor-corda-ecologica-caes',
      name: 'Brinquedo Mordedor Corda Natural (Modelo)',
      description: 'Ajuda na higiene bucal e entretenimento ativo para cães e até roedores maiores. Produto demonstrativo.',
      category: 'Brinquedos',
      animalTags: ['Cães', 'Roedores'],
      price: 34.9,
      stock: 35,
      imageUrl: 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=600&q=80',
      featured: false,
    },
    {
      slug: 'cama-nuvem-macia-lavavel',
      name: 'Cama Nuvem Lavável Verde Sálvia (Modelo)',
      description: 'Tecido respirável, enchimento antialérgico e base impermeável para cães e gatos. Produto demonstrativo.',
      category: 'Acessórios & Conforto',
      animalTags: ['Cães', 'Gatos'],
      price: 159.0,
      stock: 14,
      imageUrl: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=600&q=80',
      featured: true,
    },
    {
      slug: 'bebedouro-fonte-silenciosa-pets',
      name: 'Bebedouro Fonte Silenciosa 2L (Modelo)',
      description: 'Água sempre filtrada e corrente estimulando a hidratação diária de gatos, cães pequenos e aves. Produto demonstrativo.',
      category: 'Acessórios & Conforto',
      animalTags: ['Gatos', 'Cães', 'Aves'],
      price: 119.9,
      stock: 20,
      imageUrl: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=600&q=80',
      featured: false,
    },
  ];

  for (const prod of products) {
    await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {},
      create: prod,
    });
  }

  // 4. Serviços e Profissionais
  const servicesCount = await prisma.service.count();
  if (servicesCount === 0) {
    await prisma.service.createMany({
      data: [
        {
          name: 'Consulta Veterinária Clínica',
          category: 'VETERINARIO',
          description: 'Avaliação completa de saúde, check-up preventivo e orientações nutricionais.',
          basePrice: 140.0,
          durationMinutes: 45,
        },
        {
          name: 'Vacinação & Carteirinha Digital',
          category: 'VETERINARIO',
          description: 'Aplicação de vacinas essenciais com avaliação prévia do veterinário.',
          basePrice: 95.0,
          durationMinutes: 30,
        },
        {
          name: 'Banho Relaxante',
          category: 'BANHO_TOSA',
          description: 'Banho com produtos botânicos hipoalergênicos, secagem silenciosa e corte de unhas.',
          basePrice: 65.0,
          durationMinutes: 60,
        },
        {
          name: 'Banho + Tosa Higiênica ou Completa',
          category: 'BANHO_TOSA',
          description: 'Cuidado completo com hidratação, tosa na tesoura/máquina e escovação.',
          basePrice: 110.0,
          durationMinutes: 90,
        },
        {
          name: 'Orientação Zootécnica (Animais de Criação)',
          category: 'OUTROS',
          description: 'Consultoria preventiva de manejo, nutrição e sanidade para criação.',
          basePrice: 180.0,
          durationMinutes: 60,
        },
      ],
    });
  }

  const profCount = await prisma.professional.count();
  if (profCount === 0) {
    await prisma.professional.createMany({
      data: [
        { name: 'Dra. Helena Vasconcelos', specialty: 'Veterinário(a)', crmv: 'CRMV-SP 41289' },
        { name: 'Dr. Rafael Mendes', specialty: 'Veterinário(a) & Rural', crmv: 'CRMV-SP 38910' },
        { name: 'Camila Souza', specialty: 'Tosador(a) / Banhista' },
        { name: 'Lucas Ferreira', specialty: 'Tosador(a) / Banhista' },
      ],
    });
  }

  // 5. Artigos do Blog (Notícias & Legislação)
  const posts = [
    {
      slug: 'legislacao-guarda-responsavel-maus-tratos-brasil',
      title: 'Legislação Pet: O que diz a Lei sobre Guarda Responsável e Maus-Tratos',
      summary: 'Entenda os principais direitos dos animais domésticos no Brasil, penalidades previstas na Lei nº 14.064/2020 e deveres dos tutores.',
      content:
        'A proteção aos animais avançou significativamente no Brasil. A Lei nº 14.064/2020 alterou a Lei de Crimes Ambientais (Lei 9.605/98) aumentando a pena para maus-tratos contra cães e gatos (reclusão de 2 a 5 anos, multa e proibição da guarda).\n\nAlém disso, códigos estaduais e municipais reforçam a obrigatoriedade de abrigo adequado, água limpa, alimentação balanceada, vacinação em dia e passeios seguros com guia.\n\nNa Amigão Pet, acreditamos que informação clara ajuda tutores a cuidarem melhor de seus companheiros.',
      category: 'Legislação Animal',
      imageUrl: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80',
      authorName: 'Equipe Jurídica & Vet Amigão Pet',
    },
    {
      slug: 'normas-transporte-aereo-terrestre-pets-2026',
      title: 'Guia Prático: Regras Atualizadas para Transporte de Pets em Viagens',
      summary: 'Documentação sanitária, GTA para animais de criação, atestado veterinário e dimensões de caixa de transporte para viajar sem imprevistos.',
      content:
        'Para viajar com cães e gatos em ônibus ou aviões, o tutor precisa do Atestado de Saúde emitido por médico-veterinário (geralmente com validade de até 10 dias antes do embarque) e da carteira de vacinação antirrábica atualizada.\n\nJá para animais de criação (equinos, bovinos, aves rurais), a legislação exige a Guia de Trânsito Animal (GTA) emitida pelos órgãos de defesa agropecuária estaduais.\n\nAgende uma avaliação preventiva aqui no Amigão Pet antes de viajar!',
      category: 'Legislação Animal',
      imageUrl: 'https://images.unsplash.com/photo-1530281700549-e82e7bf110d6?auto=format&fit=crop&w=800&q=80',
      authorName: 'Dra. Helena Vasconcelos',
    },
    {
      slug: 'como-preparar-seu-pet-para-o-banho-sem-estresse',
      title: '5 Dicas para Tornar o Banho e Tosa um Momento Tranquilo',
      summary: 'Como dessensibilizar filhotes e gatos para o secador, escolher shampoos suaves e identificar sinais de conforto no petshop.',
      content:
        'O banho não precisa ser um momento de ansiedade. Comece acostumando o pet em casa ao toque nas patinhas e orelhas.\n\nNo Amigão Pet, utilizamos toalhas macias, secadores de baixo ruído e fórmulas botânicas em pH neutro para respeitar a pele do animal.\n\nDica extra: evite agendar logo após refeições pesadas e traga o brinquedo favorito dele!',
      category: 'Notícias & Cuidados',
      imageUrl: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=800&q=80',
      authorName: 'Camila Souza (Banho & Tosa)',
    },
    {
      slug: 'manejo-sustentavel-animais-de-criacao-pequenas-propriedades',
      title: 'Bem-Estar e Nutrição na Criação: Boas Práticas para Pequenos Sítios',
      summary: 'Cuidados com água fresca, suplementação mineral e calendário sanitário para aves caipiras, equinos e bovinos.',
      content:
        'O manejo moderno de animais de criação une produtividade com bem-estar animal. Garantir sombreamento no pasto, cochos limpos e suplementação mineral adequada reduz drasticamente doenças metabólicas.\n\nConfira na nossa loja modelo a categoria Linha Criação & Rural ou agende uma orientação zootécnica.',
      category: 'Animais de Criação',
      imageUrl: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=800&q=80',
      authorName: 'Dr. Rafael Mendes',
    },
  ];

  for (const post of posts) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: {},
      create: post,
    });
  }

  // 6. Configuração Inicial do Chatbot
  await prisma.chatbotConfig.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      storeName: 'Amigão Pet',
      greetingWeb: 'Olá! 🐾 Sou o assistente da Amigão Pet. Posso tirar dúvidas sobre produtos, entregas simuladas, banho & tosa ou consultas veterinárias. Como posso ajudar seu amigão hoje?',
      greetingFacebook: 'Olá! 🐾 Obrigado por chamar a Amigão Pet no Facebook! Vou te ajudar e já te envio o link direto para ver o produto ou agendar no nosso site.',
      editableInstructions:
        'Seja sempre cordial, empático e objetivo. Destaque produtos por categoria e lembre que atendemos cães, gatos, aves, roedores e animais de criação.',
      deliveryInfo:
        'Como esta é uma LOJA MODELO, não realizamos entregas reais nem cobranças. Em uma operação real, o prazo simulado seria de 1 a 3 dias úteis na região.',
      workingHours: 'Segunda a Sábado, das 08h30 às 19h00.',
    },
  });

  await prisma.socialScheduleConfig.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      enabled: true,
      postTimes: ['10:00', '15:00', '19:00'],
      includeProducts: true,
      includeServices: true,
      publishFacebook: true,
      publishInstagram: true,
    },
  });

  console.log('✅ Seed concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error('Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
