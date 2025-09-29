// Serviço para gerenciar apoiadores
import { authService } from './authService';
import { historyService } from './historyService';

// Definições das funções hierárquicas
export const hierarchicalRoles = {
  PRINCIPAL: 'Principal',
  COORDENADOR_GERAL: 'Coordenador Geral',
  COORDENADOR_REGIONAL: 'Coordenador Regional',
  LIDER: 'Líder',
  APOIADOR: 'Apoiador'
};

// Lista ordenada por hierarquia (do maior para o menor)
export const hierarchicalRolesList = [
  { name: 'Principal', label: 'Principal', level: 1 },
  { name: 'Coordenador Geral', label: 'Coordenador Geral', level: 2 },
  { name: 'Coordenador Regional', label: 'Coordenador Regional', level: 3 },
  { name: 'Líder', label: 'Líder', level: 4 },
  { name: 'Apoiador', label: 'Apoiador', level: 5 }
];

// Funções que podem cadastrar apoiadores
export const canRegisterSupporters = (role) => {
  const hierarchicalRoles = ['Principal', 'Coordenador Geral', 'Coordenador Regional', 'Líder'];
  return hierarchicalRoles.includes(role);
};

// Função para verificar se um apoiador é subordinado de outro (direto ou indireto)
export const isSubordinate = (targetSupporter, userId, allSupporters) => {
  if (!targetSupporter || !userId) return false;
  
  // Verificar subordinação direta
  if (targetSupporter.subordinateOf === userId) return true;
  
  // Verificar subordinação indireta (recursiva)
  if (targetSupporter.subordinateOf) {
    const superior = allSupporters.find(s => s.id === targetSupporter.subordinateOf);
    if (superior) {
      return isSubordinate(superior, userId, allSupporters);
    }
  }
  
  return false;
};

// Função para verificar se um usuário pode editar um apoiador específico
export const canEditSupporter = (userRole, userId, targetSupporter, allSupporters = []) => {
  if (!targetSupporter) return false;
  
  // Administrador pode editar qualquer apoiador
  if (userRole === 'admin' || userRole === 'Administrador') return true;
  
  // Principal pode editar qualquer apoiador
  if (userRole === 'Principal') return true;
  
  // Coordenador Geral pode editar qualquer apoiador, com exceção do Principal
  if (userRole === 'Coordenador Geral') {
    return targetSupporter.hierarchicalRole !== 'Principal';
  }
  
  // Coordenador Regional e Líder podem editar apenas apoiadores subordinados a eles
  if (userRole === 'Coordenador Regional' || userRole === 'Líder') {
    return isSubordinate(targetSupporter, userId, allSupporters);
  }
  
  return false;
};

// Função para verificar se um usuário pode deletar um apoiador específico
export const canDeleteSupporter = (userRole, userId, targetSupporter, allSupporters = []) => {
  if (!targetSupporter) return false;
  
  // Administrador pode excluir qualquer apoiador
  if (userRole === 'admin' || userRole === 'Administrador') return true;
  
  // Principal pode excluir qualquer apoiador
  if (userRole === 'Principal') return true;
  
  // Coordenador Geral pode excluir qualquer apoiador, com exceção do Principal
  if (userRole === 'Coordenador Geral') {
    return targetSupporter.hierarchicalRole !== 'Principal';
  }
  
  // Coordenador Regional e Líder podem excluir apenas apoiadores subordinados a eles
  if (userRole === 'Coordenador Regional' || userRole === 'Líder') {
    return isSubordinate(targetSupporter, userId, allSupporters);
  }
  
  return false;
};

// Função para filtrar apoiadores baseado nas permissões do usuário
export const filterSupportersByPermissions = (supporters, userRole, userId) => {
  
  // Principal e Coordenadores veem todos os usuários cadastrados
  if (userRole === 'admin' || userRole === 'principal' || userRole === 'Principal' || 
      userRole === 'coordenador_geral' || userRole === 'coordenador_regional' ||
      userRole === 'Coordenador Geral' || userRole === 'Coordenador Regional' || 
      userRole === 'Coordenador') {
    return supporters;
  }
  
  // Para Líderes e Apoiadores (sem função): veem apenas seu cadastro e subordinados diretos e indiretos
  if (userRole === 'Líder' || userRole === 'Apoiador' || !userRole) {
    // Converter userId para número para garantir comparação correta
    const userIdNumber = parseInt(userId);
    
    // Função recursiva para encontrar todos os subordinados diretos e indiretos
    const getAllSubordinates = (leaderId, allSupporters) => {
      const subordinates = [];
      const directSubordinates = allSupporters.filter(s => s.subordinateOf === leaderId);
      
      directSubordinates.forEach(subordinate => {
        subordinates.push(subordinate);
        // Buscar subordinados dos subordinados recursivamente
        const indirectSubordinates = getAllSubordinates(subordinate.id, allSupporters);
        subordinates.push(...indirectSubordinates);
      });
      
      return subordinates;
    };
    
    // Encontrar o usuário atual nos apoiadores
    const currentUser = supporters.find(s => s.id === userIdNumber);
    
    if (!currentUser) {
      return supporters.filter(s => s.registeredBy === userIdNumber);
    }
    
    // Obter todos os subordinados diretos e indiretos do usuário
    const allSubordinates = getAllSubordinates(userIdNumber, supporters);
    const subordinateIds = allSubordinates.map(s => s.id);
    
    // IMPORTANTE: Incluir o próprio usuário para que tenha acesso ao seu cadastro
    subordinateIds.push(userIdNumber);
    
    // Retornar apenas o usuário e seus subordinados diretos e indiretos
    return supporters.filter(supporter => subordinateIds.includes(supporter.id));
  }
  
  // Para outros papéis, manter a lógica original
  return supporters.filter(supporter => {
    // Pode ver a si mesmo
    if (supporter.registeredBy === userId) return true;
    
    // Pode ver seus subordinados diretos e indiretos
    const userLevel = hierarchicalRolesList.find(r => r.name === userRole)?.level || 999;
    const supporterLevel = hierarchicalRolesList.find(r => r.name === supporter.hierarchicalRole)?.level || 999;
    
    return userLevel < supporterLevel;
  });
};

// Função para verificar se o usuário pode criar novos apoiadores
export const canCreateSupporter = (userRole) => {
  // Admin pode criar qualquer apoiador
  if (userRole === 'admin') {
    return true;
  }

  // Apenas Principal, Coordenador Geral e Coordenador Regional podem criar novos apoiadores
  const allowedRoles = ['Principal', 'Coordenador Geral', 'Coordenador Regional'];
  return allowedRoles.includes(userRole);
};

// Função alternativa para verificar se o usuário pode criar novos apoiadores
export const checkCanCreateSupporter = (userRole) => {
  // Admin pode criar qualquer apoiador
  if (userRole === 'admin') {
    return true;
  }

  // Apenas Principal, Coordenador Geral e Coordenador Regional podem criar novos apoiadores
  const allowedRoles = ['Principal', 'Coordenador Geral', 'Coordenador Regional'];
  return allowedRoles.includes(userRole);
};

// Mock data para apoiadores
const mockSupporters = [
  {
    id: 1,
    name: 'João Silva',
    cpf: '12345678901',
    email: 'joao.silva@email.com',
    phone: '11999991234',
    birthDate: '1985-03-15',
    age: 39,
    gender: 'Homem',
    cep: '01310100',
    address: 'Av. Paulista',
    number: '1000',
    complement: 'Apto 101',
    neighborhood: 'Bela Vista',
    city: 'São Paulo',
    state: 'SP',
    profession: 'Empresário',
    hierarchicalRole: 'Principal',
    notes: 'Principal - Primeiro apoiador cadastrado no sistema',
    status: 'active',
    subordinateOf: null,
    registeredBy: 1,
    lgpdAccepted: true,
    lgpdDate: '2024-01-15T10:30:00Z',
    searchTerms: 'joao silva',
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: '2024-01-15T10:30:00Z'
  },
  {
    id: 2,
    name: 'Maria Santos',
    cpf: '98765432109',
    email: 'maria.santos@email.com',
    phone: '11888885678',
    birthDate: '1990-07-22',
    age: 34,
    gender: 'Mulher',
    cep: '04038001',
    address: 'Rua Vergueiro',
    number: '500',
    complement: '',
    neighborhood: 'Vila Mariana',
    city: 'São Paulo',
    state: 'SP',
    profession: 'Advogada',
    hierarchicalRole: 'Coordenador Geral',
    notes: 'Coordenadora Geral da região Sul',
    status: 'active',
    subordinateOf: 1,
    registeredBy: 1,
    lgpdAccepted: true,
    lgpdDate: '2024-01-16T14:20:00Z',
    searchTerms: 'maria santos',
    createdAt: '2024-01-16T14:20:00Z',
    updatedAt: '2024-01-16T14:20:00Z'
  },
  {
    id: 3,
    name: 'Pedro Oliveira',
    cpf: '45678912345',
    email: 'pedro.oliveira@email.com',
    phone: '11777779012',
    birthDate: '1978-12-03',
    age: 45,
    gender: 'Homem',
    cep: '05402000',
    address: 'Rua Teodoro Sampaio',
    number: '800',
    complement: 'Casa',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    state: 'SP',
    profession: 'Engenheiro',
    hierarchicalRole: 'Líder',
    notes: 'Líder local muito ativo',
    status: 'active',
    subordinateOf: 2,
    registeredBy: 2,
    lgpdAccepted: true,
    lgpdDate: '2024-01-17T09:15:00Z',
    searchTerms: 'pedro oliveira',
    createdAt: '2024-01-17T09:15:00Z',
    updatedAt: '2024-01-17T09:15:00Z'
  },
  {
    id: 4,
    name: 'Ana Costa',
    cpf: '78912345678',
    email: 'ana.costa@email.com',
    phone: '11666667890',
    birthDate: '1988-05-10',
    age: 36,
    gender: 'Mulher',
    cep: '02071000',
    address: 'Rua Voluntários da Pátria',
    number: '300',
    complement: 'Bloco B',
    neighborhood: 'Santana',
    city: 'São Paulo',
    state: 'SP',
    profession: 'Professora',
    hierarchicalRole: 'Coordenador Regional',
    notes: 'Coordenadora Regional Norte',
    status: 'active',
    subordinateOf: 2,
    registeredBy: 1,
    lgpdAccepted: true,
    lgpdDate: '2024-01-18T11:45:00Z',
    searchTerms: 'ana costa',
    createdAt: '2024-01-18T11:45:00Z',
    updatedAt: '2024-01-18T11:45:00Z'
  },
  {
    id: 5,
    name: 'Ana Líder',
    cpf: '11122233344',
    email: 'lider@sistema.com',
    phone: '11444445555',
    birthDate: '1985-08-15',
    age: 39,
    gender: 'Mulher',
    cep: '04567000',
    address: 'Rua das Flores',
    number: '123',
    complement: 'Apto 45',
    neighborhood: 'Vila Mariana',
    city: 'São Paulo',
    state: 'SP',
    profession: 'Gerente',
    hierarchicalRole: 'Líder',
    notes: 'Líder ativa da região',
    status: 'active',
    subordinateOf: 4,
    registeredBy: 4,
    lgpdAccepted: true,
    lgpdDate: '2024-01-20T08:00:00Z',
    searchTerms: 'ana lider',
    createdAt: '2024-01-20T08:00:00Z',
    updatedAt: '2024-01-20T08:00:00Z'
  },
  {
    id: 6,
    name: 'Carlos Ferreira',
    cpf: '32165498712',
    email: 'carlos.ferreira@email.com',
    phone: '11555554321',
    birthDate: '1992-11-28',
    age: 32,
    gender: 'Homem',
    cep: '03058000',
    address: 'Av. Celso Garcia',
    number: '1500',
    complement: '',
    neighborhood: 'Belém',
    city: 'São Paulo',
    state: 'SP',
    profession: 'Vendedor',
    hierarchicalRole: 'Apoiador',
    notes: 'Apoiador dedicado',
    status: 'inactive',
    subordinateOf: 5,
    registeredBy: 5,
    lgpdAccepted: true,
    lgpdDate: '2024-01-19T16:30:00Z',
    searchTerms: 'carlos ferreira',
    createdAt: '2024-01-19T16:30:00Z',
    updatedAt: '2024-01-19T16:30:00Z'
  },
  {
    id: 7,
    name: 'Lucia Mendes',
    cpf: '55566677788',
    email: 'lucia.mendes@email.com',
    phone: '68333334444',
    birthDate: '1987-04-12',
    age: 37,
    gender: 'Mulher',
    cep: '69900000',
    address: 'Rua das Palmeiras',
    number: '456',
    complement: 'Casa 2',
    neighborhood: 'Centro',
    city: 'Rio Branco',
    state: 'AC',
    profession: 'Enfermeira',
    hierarchicalRole: 'Apoiador',
    notes: 'Apoiadora confirmada',
    status: 'active',
    subordinateOf: 3,
    registeredBy: 3,
    lgpdAccepted: true,
    lgpdDate: '2024-01-21T10:00:00Z',
    searchTerms: 'lucia mendes',
    createdAt: '2024-01-21T10:00:00Z',
    updatedAt: '2024-01-21T10:00:00Z'
  },
  {
    id: 8,
    name: 'Roberto Silva',
    cpf: '99988877766',
    email: 'roberto.silva@email.com',
    phone: '68222223333',
    birthDate: '1975-09-30',
    age: 49,
    gender: 'Homem',
    cep: '69980000',
    address: 'Av. Brasil',
    number: '789',
    complement: 'Sala 10',
    neighborhood: 'Centro',
    city: 'Cruzeiro do Sul',
    state: 'AC',
    profession: 'Comerciante',
    hierarchicalRole: 'Apoiador',
    notes: 'Apoiador em dúvida sobre participação',
    status: 'inactive',
    subordinateOf: 4,
    registeredBy: 4,
    lgpdAccepted: true,
    lgpdDate: '2024-01-22T14:30:00Z',
    searchTerms: 'roberto silva',
    createdAt: '2024-01-22T14:30:00Z',
    updatedAt: '2024-01-22T14:30:00Z'
  },
  {
    id: 9,
    name: 'Fernanda Costa',
    cpf: '11223344556',
    email: 'fernanda.costa@email.com',
    phone: '68111112222',
    birthDate: '1993-06-18',
    age: 31,
    gender: 'Mulher',
    cep: '69940000',
    address: 'Rua dos Lírios',
    number: '321',
    complement: 'Apto 15',
    neighborhood: 'Centro',
    city: 'Sena Madureira',
    state: 'AC',
    profession: 'Designer',
    hierarchicalRole: 'Apoiador',
    notes: 'Apoiadora muito engajada',
    status: 'active',
    subordinateOf: 5,
    registeredBy: 5,
    lgpdAccepted: true,
    lgpdDate: '2024-01-23T09:15:00Z',
    searchTerms: 'fernanda costa',
    createdAt: '2024-01-23T09:15:00Z',
    updatedAt: '2024-01-23T09:15:00Z'
  }
];

// Simular delay de rede
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const supporterService = {
  // Buscar apoiadores com filtros
  async getSupporters(filters = {}) {
    await new Promise(resolve => setTimeout(resolve, 500)); // Simula delay da API
    
    let filteredSupporters = [...mockSupporters];
    
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filteredSupporters = filteredSupporters.filter(supporter => 
        supporter.name.toLowerCase().includes(searchTerm) ||
        supporter.cpf.includes(searchTerm) ||
        supporter.phone.includes(searchTerm) ||
        supporter.email.toLowerCase().includes(searchTerm) ||
        supporter.searchTerms.includes(searchTerm)
      );
    }

    if (filters.status) {
      filteredSupporters = filteredSupporters.filter(supporter => 
        supporter.status === filters.status
      );
    }

    if (filters.city) {
      filteredSupporters = filteredSupporters.filter(supporter => 
        supporter.city.toLowerCase().includes(filters.city.toLowerCase())
      );
    }

    if (filters.neighborhood) {
      filteredSupporters = filteredSupporters.filter(supporter => 
        supporter.neighborhood.toLowerCase().includes(filters.neighborhood.toLowerCase())
      );
    }



    if (filters.leader) {
      // Filtrar por função hierárquica específica
      filteredSupporters = filteredSupporters.filter(supporter => 
        supporter.hierarchicalRole === filters.leader
      );
    }

    // Paginação
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedSupporters = filteredSupporters.slice(startIndex, endIndex);

    return {
      data: paginatedSupporters,
      total: filteredSupporters.length,
      page: page,
      limit: limit,
      totalPages: Math.ceil(filteredSupporters.length / limit)
    };
  },

  // Buscar apoiador por ID
  async getSupporterById(id) {
    await delay(300);
    const supporter = mockSupporters.find(s => s.id === parseInt(id));
    if (!supporter) {
      throw new Error('Apoiador não encontrado');
    }
    return supporter;
  },

  // Criar novo apoiador
  async createSupporter(supporterData) {
    await delay(800);
    
    // Validar CPF único
    const existingCpf = mockSupporters.find(s => s.cpf === supporterData.cpf);
    if (existingCpf) {
      throw new Error('CPF já cadastrado');
    }

    // Validar subordinador se especificado
    if (supporterData.subordinateOf) {
      const superior = mockSupporters.find(s => s.id === supporterData.subordinateOf);
      if (!superior) {
        throw new Error('Subordinador especificado não encontrado');
      }
      if (superior.status !== 'active') {
        throw new Error('Subordinador especificado não está ativo');
      }
    }

    // Definir função hierárquica padrão se não especificada
    const hierarchicalRole = supporterData.hierarchicalRole || 'Apoiador';
    
    const newSupporter = {
      id: Math.max(...mockSupporters.map(s => s.id)) + 1,
      ...supporterData,
      hierarchicalRole,
      lgpdAccepted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    mockSupporters.push(newSupporter);
    return newSupporter;
  },

  // Atualizar apoiador
  async updateSupporter(id, supporterData) {
    await delay(600);
    
    const index = mockSupporters.findIndex(s => s.id === parseInt(id));
    if (index === -1) {
      throw new Error('Apoiador não encontrado');
    }

    const currentSupporter = mockSupporters[index];

    // Validar subordinador se especificado
    if (supporterData.subordinateOf) {
      const superior = mockSupporters.find(s => s.id === supporterData.subordinateOf);
      if (!superior) {
        throw new Error('Subordinador especificado não encontrado');
      }
      if (superior.status !== 'active') {
        throw new Error('Subordinador especificado não está ativo');
      }
      // Evitar subordinação circular
      if (superior.id === currentSupporter.id) {
        throw new Error('Um apoiador não pode ser subordinado a si mesmo');
      }
    }

    // Verificar se é o Principal e se está tentando alterar a função
    if (currentSupporter.hierarchicalRole === 'Principal' && 
        supporterData.hierarchicalRole && 
        supporterData.hierarchicalRole !== 'Principal') {
      throw new Error('A função do Principal não pode ser alterada');
    }
    
    mockSupporters[index] = {
      ...mockSupporters[index],
      ...supporterData,
      updatedAt: new Date().toISOString()
    };
    
    return mockSupporters[index];
  },

  // Deletar apoiador
  async deleteSupporter(id) {
    await delay(400);
    
    const index = mockSupporters.findIndex(s => s.id === parseInt(id));
    if (index === -1) {
      throw new Error('Apoiador não encontrado');
    }
    
    mockSupporters.splice(index, 1);
    return { success: true };
  },

  // Deletar todos os apoiadores (apenas para administradores)
  async deleteAllSupporters() {
    await delay(800);
    
    // Manter apenas o Principal (primeiro apoiador)
    const principal = mockSupporters.find(s => s.subordinateOf === null);
    if (principal) {
      mockSupporters.length = 0;
      mockSupporters.push(principal);
      return { 
        success: true, 
        message: 'Todos os apoiadores foram excluídos, exceto o Principal',
        remaining: 1 
      };
    } else {
      mockSupporters.length = 0;
      return { 
        success: true, 
        message: 'Todos os apoiadores foram excluídos',
        remaining: 0 
      };
    }
  },

  // Buscar subordinados de um apoiador
  async getSubordinates(supporterId) {
    await delay(400);
    return mockSupporters.filter(s => s.subordinateOf === parseInt(supporterId));
  },

  // Buscar possíveis subordinadores (apoiadores já cadastrados)
  async getPossibleSuperiors(excludeId = null) {
    await delay(300);
    
    return mockSupporters
      .filter(supporter => {
        // Excluir o próprio apoiador se estiver editando
        if (excludeId && supporter.id === parseInt(excludeId)) {
          return false;
        }
        // Retornar apenas apoiadores ativos
        return supporter.status === 'active';
      })
      .map(supporter => ({
        id: supporter.id,
        name: supporter.name,
        profession: supporter.profession,
        label: `${supporter.name} (${supporter.profession})`
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  // Estatísticas gerais
  async getStatistics() {
    await delay(300);
    
    const total = mockSupporters.length;
    const active = mockSupporters.filter(s => s.status === 'active').length;
    const pending = mockSupporters.filter(s => s.status === 'pending').length;
    const inactive = mockSupporters.filter(s => s.status === 'inactive').length;
    
    return {
      total,
      active,
      pending,
      inactive,
      byNeighborhood: this.getByNeighborhood(),
      recentRegistrations: this.getRecentRegistrations()
    };
  },

  // Apoiadores por bairro
  getByNeighborhood() {
    const neighborhoods = {};
    mockSupporters.forEach(supporter => {
      const neighborhood = supporter.neighborhood;
      neighborhoods[neighborhood] = (neighborhoods[neighborhood] || 0) + 1;
    });
    
    return Object.entries(neighborhoods)
      .map(([name, supporters]) => ({ name, supporters }))
      .sort((a, b) => b.supporters - a.supporters);
  },

  // Registros recentes
  getRecentRegistrations() {
    return mockSupporters
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);
  },

  // Aniversariantes da semana
  async getBirthdaysThisWeek() {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    const birthdaysThisWeek = mockSupporters.filter(supporter => {
      const birthDate = new Date(supporter.birthDate);
      const thisYearBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
      return thisYearBirthday >= today && thisYearBirthday <= nextWeek;
    });

    // Se não há aniversariantes reais esta semana, retornar alguns dados de exemplo
    if (birthdaysThisWeek.length === 0) {
      return [
        { 
          name: 'José Ferreira', 
          phone: '(11) 99999-1234', 
          date: 'Hoje',
          birthDate: new Date().toISOString().split('T')[0]
        },
        { 
          name: 'Lucia Mendes', 
          phone: '(11) 99999-5678', 
          date: 'Amanhã',
          birthDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        },
        { 
          name: 'Roberto Silva', 
          phone: '(11) 99999-9012', 
          date: '25/01',
          birthDate: '1985-01-25'
        },
      ];
    }

    return birthdaysThisWeek.map(supporter => ({
      name: supporter.name,
      phone: supporter.phone,
      date: this.formatBirthdayDate(supporter.birthDate),
      birthDate: supporter.birthDate
    }));
  },

  formatBirthdayDate(birthDate) {
    const today = new Date();
    const birthday = new Date(birthDate);
    const thisYearBirthday = new Date(today.getFullYear(), birthday.getMonth(), birthday.getDate());
    
    const diffTime = thisYearBirthday.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Hoje';
    if (diffDays === 1) return 'Amanhã';
    
    return thisYearBirthday.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  },

  // Agenda da semana
  async getWeeklyAgenda() {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const today = new Date();
    const weekDays = [];
    
    // Gerar próximos 7 dias
    for (let i = 0; i < 7; i++) {
      const date = new Date(today.getTime() + i * 24 * 60 * 60 * 1000);
      weekDays.push(date);
    }

    // Dados de exemplo da agenda
    const agendaItems = [
      {
        id: 1,
        title: 'Reunião com Líderes - Zona Norte',
        date: weekDays[0],
        time: '19:00',
        type: 'reuniao',
        status: 'agendada',
        responsible: 'Maria Santos',
        location: 'Centro Comunitário - Vila Nova'
      },
      {
        id: 2,
        title: 'Visita aos Apoiadores - Centro',
        date: weekDays[1],
        time: '14:00',
        type: 'visita',
        status: 'agendada',
        responsible: 'João Silva',
        location: 'Rua das Flores, 123'
      },
      {
        id: 3,
        title: 'Evento de Mobilização',
        date: weekDays[2],
        time: '18:30',
        type: 'evento',
        status: 'confirmada',
        responsible: 'Ana Costa',
        location: 'Praça Central'
      },
      {
        id: 4,
        title: 'Capacitação de Equipe',
        date: weekDays[4],
        time: '16:00',
        type: 'capacitacao',
        status: 'agendada',
        responsible: 'Carlos Oliveira',
        location: 'Sede da Campanha'
      },
      {
        id: 5,
        title: 'Panfletagem - Zona Sul',
        date: weekDays[5],
        time: '08:00',
        type: 'panfletagem',
        status: 'agendada',
        responsible: 'Lucia Mendes',
        location: 'Terminal Rodoviário'
      }
    ];

    return agendaItems.map(item => ({
      ...item,
      dateFormatted: item.date.toLocaleDateString('pt-BR', { 
        weekday: 'short', 
        day: '2-digit', 
        month: '2-digit' 
      }),
      dayOfWeek: item.date.toLocaleDateString('pt-BR', { weekday: 'long' })
    }));
  },

  // Validar CPF único
  async validateUniqueCPF(cpf, excludeId = null) {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const cleanCPF = cpf.replace(/\D/g, '');
    const existing = mockSupporters.find(supporter => 
      supporter.cpf === cleanCPF && supporter.id !== excludeId
    );
    
    return !existing;
  },

  // Validar email único
  async validateUniqueEmail(email, excludeId = null) {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const existing = mockSupporters.find(supporter => 
      supporter.email.toLowerCase() === email.toLowerCase() && supporter.id !== excludeId
    );
    
    return !existing;
  },

  // Buscar apoiadores por CEP
  async getSupportersByCEP(cep) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const cleanCEP = cep.replace(/\D/g, '');
    return mockSupporters.filter(supporter => supporter.cep === cleanCEP);
  },

  // Buscar apoiadores por bairro
  async getSupportersByNeighborhood(neighborhood) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    return mockSupporters.filter(supporter => 
      supporter.neighborhood.toLowerCase().includes(neighborhood.toLowerCase())
    );
  },

  // Exportar dados para CSV
  async exportToCSV(filters = {}) {
    const { data } = await this.getSupporters(filters);
    
    const headers = [
      'ID', 'Nome', 'CPF', 'Email', 'Telefone', 'Data Nascimento', 'Idade',
      'CEP', 'Endereço', 'Número', 'Complemento', 'Bairro', 'Cidade', 'Estado',
      'Profissão', 'Status', 'Observações', 'Data Cadastro'
    ];

    const csvContent = [
      headers.join(','),
      ...data.map(supporter => [
        supporter.id,
        `"${supporter.name}"`,
        supporter.cpf,
        supporter.email,
        supporter.phone,
        supporter.birthDate,
        supporter.age,
        supporter.cep,
        `"${supporter.address}"`,
        supporter.number,
        `"${supporter.complement}"`,
        `"${supporter.neighborhood}"`,
        `"${supporter.city}"`,
        supporter.state,
        `"${supporter.profession}"`,
        supporter.status,
        `"${supporter.notes}"`,
        new Date(supporter.createdAt).toLocaleDateString('pt-BR')
      ].join(','))
    ].join('\n');

    return csvContent;
  },

  // Obter estatísticas detalhadas
  async getDetailedStatistics() {
    await new Promise(resolve => setTimeout(resolve, 400));
    
    const total = mockSupporters.length;
    const active = mockSupporters.filter(s => s.status === 'active').length;
    const pending = mockSupporters.filter(s => s.status === 'pending').length;
    const inactive = mockSupporters.filter(s => s.status === 'inactive').length;

    // Estatísticas por idade
    const ageGroups = {
      '16-25': 0,
      '26-35': 0,
      '36-45': 0,
      '46-55': 0,
      '56-65': 0,
      '65+': 0
    };

    mockSupporters.forEach(supporter => {
      const age = supporter.age;
      if (age >= 16 && age <= 25) ageGroups['16-25']++;
      else if (age >= 26 && age <= 35) ageGroups['26-35']++;
      else if (age >= 36 && age <= 45) ageGroups['36-45']++;
      else if (age >= 46 && age <= 55) ageGroups['46-55']++;
      else if (age >= 56 && age <= 65) ageGroups['56-65']++;
      else if (age > 65) ageGroups['65+']++;
    });

    // Estatísticas por bairro
    const neighborhoodStats = {};
    mockSupporters.forEach(supporter => {
      const neighborhood = supporter.neighborhood;
      neighborhoodStats[neighborhood] = (neighborhoodStats[neighborhood] || 0) + 1;
    });

    return {
      total,
      byStatus: { active, pending, inactive },
      byAge: ageGroups,
      byNeighborhood: neighborhoodStats
    };
  },



  // Excluir apoiador e seus subordinados
  async deleteWithSubordinates(supporterId, deleteSubordinates = true) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const subordinates = await this.getSubordinates(supporterId);
    
    if (deleteSubordinates) {
      // Excluir todos os subordinados
      subordinates.forEach(subordinate => {
        const index = mockSupporters.findIndex(s => s.id === subordinate.id);
        if (index !== -1) {
          mockSupporters.splice(index, 1);
        }
      });
    }
    
    // Excluir o apoiador principal
    const index = mockSupporters.findIndex(s => s.id === supporterId);
    if (index !== -1) {
      mockSupporters.splice(index, 1);
    }
    
    return {
      deletedSupporter: supporterId,
      deletedSubordinates: deleteSubordinates ? subordinates.map(s => s.id) : [],
      subordinatesCount: subordinates.length
    };
  },

  // Inativar apoiador e seus subordinados
  async inactivateWithSubordinates(supporterId, inactivateSubordinates = true) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const subordinates = await this.getSubordinates(supporterId);
    const supporter = mockSupporters.find(s => s.id === supporterId);
    
    if (!supporter) {
      throw new Error('Apoiador não encontrado');
    }

    // Função para obter todos os subordinados recursivamente
    const getAllSubordinatesRecursively = (parentId) => {
      const directSubordinates = mockSupporters.filter(s => s.subordinateOf === parentId && s.status !== 'inactive');
      let allSubordinates = [...directSubordinates];
      
      directSubordinates.forEach(subordinate => {
        allSubordinates = allSubordinates.concat(getAllSubordinatesRecursively(subordinate.id));
      });
      
      return allSubordinates;
    };

    // Função para recalcular contadores de todos os líderes afetados
    const recalculateLeaderCounts = () => {
      // Obter todos os líderes únicos que podem ter sido afetados
      const affectedLeaderIds = new Set();
      
      // Adicionar o líder direto do apoiador inativado
      if (supporter.subordinateOf) {
        affectedLeaderIds.add(supporter.subordinateOf);
      }
      
      // Adicionar todos os líderes na hierarquia acima
      let currentLeaderId = supporter.subordinateOf;
      while (currentLeaderId) {
        const leader = mockSupporters.find(s => s.id === currentLeaderId);
        if (leader && leader.subordinateOf) {
          affectedLeaderIds.add(leader.subordinateOf);
          currentLeaderId = leader.subordinateOf;
        } else {
          break;
        }
      }

      // Para cada líder afetado, recalcular seus contadores
      affectedLeaderIds.forEach(leaderId => {
        const leader = mockSupporters.find(s => s.id === leaderId);
        if (leader) {
          // Atualizar timestamp para indicar que houve mudança
          leader.updatedAt = new Date().toISOString();
        }
      });
    };
    
    if (inactivateSubordinates) {
      // Obter todos os subordinados recursivamente
      const allSubordinates = getAllSubordinatesRecursively(supporterId);
      
      // Inativar todos os subordinados
      allSubordinates.forEach(subordinate => {
        subordinate.status = 'inactive';
        subordinate.updatedAt = new Date().toISOString();
      });
    }
    
    // Inativar o apoiador principal
    supporter.status = 'inactive';
    supporter.updatedAt = new Date().toISOString();
    
    // Recalcular contadores dos líderes
    recalculateLeaderCounts();
    
    return {
      inactivatedSupporter: supporterId,
      inactivatedSubordinates: inactivateSubordinates ? subordinates.map(s => s.id) : [],
      subordinatesCount: subordinates.length,
      message: `Apoiador inativado com sucesso. ${inactivateSubordinates ? `${subordinates.length} subordinados também foram inativados.` : ''} Contadores dos líderes foram atualizados.`
    };
  },

  // Realocar subordinados para um novo líder
  async reallocateSubordinates(fromSupporterId, toSupporterId) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const subordinates = mockSupporters.filter(s => s.subordinateOf === fromSupporterId);
    
    subordinates.forEach(subordinate => {
      subordinate.subordinateOf = toSupporterId;
      subordinate.updatedAt = new Date().toISOString();
    });
    
    return {
      reallocatedCount: subordinates.length,
      subordinates: subordinates.map(s => ({ id: s.id, name: s.name }))
    };
  },

  // Buscar apoiadores disponíveis para realocação (excluindo o próprio apoiador e seus subordinados)
  async getAvailableLeaders(excludeSupporterId) {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const subordinates = await this.getSubordinates(excludeSupporterId);
    const subordinateIds = subordinates.map(s => s.id);
    
    return mockSupporters.filter(supporter => 
      supporter.id !== excludeSupporterId && 
      !subordinateIds.includes(supporter.id) &&
      supporter.status === 'active'
    ).map(supporter => ({
      id: supporter.id,
      name: supporter.name,
      hierarchicalRole: supporter.hierarchicalRole,
      neighborhood: supporter.neighborhood,
      city: supporter.city
    }));
  },

  // Funções auxiliares para registrar histórico
  async logSupporterAction(actionType, supporterId, changes = {}, description = '', performedBy = null) {
    try {
      const currentUser = performedBy || authService.getCurrentUser();
      if (!currentUser) return;

      await historyService.logAction({
        supporterId,
        action: actionType,
        description,
        changes,
        performedBy: {
          id: currentUser.id,
          name: currentUser.name,
          role: currentUser.hierarchicalRole || currentUser.role
        },
        ip: 'localhost', // Em produção, pegar o IP real
        userAgent: navigator.userAgent
      });
    } catch (error) {
      console.error('Erro ao registrar histórico:', error);
    }
  },

  // Verificar se uma alteração de subordinação criaria hierarquia circular
  async checkCircularHierarchy(supporterId, newLeaderId) {
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const subordinates = await this.getSubordinates(supporterId);
    return subordinates.some(sub => sub.id === newLeaderId);
  },

  // Validar se um usuário pode alterar a subordinação de um apoiador
  async canChangeSubordination(userId, supporterId) {
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const user = mockSupporters.find(s => s.id === userId);
    const supporter = mockSupporters.find(s => s.id === supporterId);
    
    if (!user || !supporter) return false;

    // Administradores podem alterar qualquer subordinação
    if (user.role === 'Administrador') return true;

    // Principais podem alterar subordinação (exceto de outros Principais)
    if (user.hierarchicalRole === 'Principal') {
      return supporter.hierarchicalRole !== 'Principal';
    }

    // Outros usuários só podem alterar subordinação de seus próprios subordinados
    const userSubordinates = await this.getSubordinates(userId);
    return userSubordinates.some(sub => sub.id === supporterId);
  },

  // Função para comparar objetos e gerar mudanças
  generateChanges(oldData, newData) {
    const changes = {};
    const fieldsToTrack = [
      'name', 'email', 'phone', 'role', 'hierarchicalRole', 'status', 
      'subordinateOf', 'address', 'neighborhood', 'city', 'birthDate', 
      'lgpdAccepted', 'inactivationReason'
    ];

    fieldsToTrack.forEach(field => {
      const oldValue = oldData?.[field];
      const newValue = newData?.[field];

      if (oldValue !== newValue) {
        changes[field] = {
          old: oldValue,
          new: newValue
        };
      }
    });

    return changes;
  },

  // Buscar apoiadores que têm pelo menos um subordinado
  async getSupportersWithSubordinates() {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const { data: allSupporters } = await this.getSupporters();
    const supportersWithSubs = [];

    for (const supporter of allSupporters) {
      const subordinates = await this.getSubordinates(supporter.id);
      if (subordinates.length > 0) {
        // Construir árvore hierárquica para contar subordinados recursivamente
        const hierarchyTree = await this.buildHierarchyTree(supporter.id, {});
        const totalSubordinates = hierarchyTree.totalSubordinates || subordinates.length;
        
        supportersWithSubs.push({
          ...supporter,
          subordinatesCount: totalSubordinates
        });
      }
    }

    return supportersWithSubs.sort((a, b) => a.name.localeCompare(b.name));
  },

  // Construir árvore hierárquica completa de um apoiador
  async buildHierarchyTree(leaderId, filters = {}) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const leader = await this.getSupporterById(leaderId);
    if (!leader) return null;

    const buildSubTree = async (supporterId, level = 0) => {
      const supporter = await this.getSupporterById(supporterId);
      if (!supporter) return null;

      // Aplicar filtros
      if (!this.matchesFilters(supporter, filters)) {
        return null;
      }

      const subordinates = await this.getSubordinates(supporterId);
      const children = [];

      for (const sub of subordinates) {
        const childTree = await buildSubTree(sub.id, level + 1);
        if (childTree) {
          children.push(childTree);
        }
      }

      return {
        ...supporter,
        level,
        children: children.sort((a, b) => a.name.localeCompare(b.name)),
        hasChildren: children.length > 0,
        totalSubordinates: this.countTotalSubordinates(children)
      };
    };

    return await buildSubTree(leaderId);
  },

  // Verificar se um apoiador corresponde aos filtros
  matchesFilters(supporter, filters) {
    if (filters.role && supporter.hierarchicalRole !== filters.role) {
      return false;
    }
    if (filters.neighborhood && supporter.neighborhood !== filters.neighborhood) {
      return false;
    }
    if (filters.city && supporter.city !== filters.city) {
      return false;
    }
    if (filters.name && !supporter.name.toLowerCase().includes(filters.name.toLowerCase())) {
      return false;
    }
    if (filters.cpf && !supporter.cpf.includes(filters.cpf)) {
      return false;
    }
    if (filters.status && supporter.status !== filters.status) {
      return false;
    }
    if (filters.isSystemUser !== undefined && supporter.isSystemUser !== filters.isSystemUser) {
      return false;
    }
    return true;
  },

  // Contar total de subordinados recursivamente
  countTotalSubordinates(children) {
    let total = children.length;
    for (const child of children) {
      total += child.totalSubordinates || 0;
    }
    return total;
  },

  // Buscar opções únicas para filtros
  async getFilterOptions() {
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const { data: allSupporters } = await this.getSupporters();
    
    const roles = [...new Set(allSupporters.map(s => s.hierarchicalRole))].filter(Boolean);
    const neighborhoods = [...new Set(allSupporters.map(s => s.neighborhood))].filter(Boolean);
    const cities = [...new Set(allSupporters.map(s => s.city))].filter(Boolean);
    const statuses = [...new Set(allSupporters.map(s => s.status))].filter(Boolean);

    return {
      roles: roles.sort(),
      neighborhoods: neighborhoods.sort(),
      cities: cities.sort(),
      statuses: statuses.sort()
    };
  },

  // Buscar apoiadores em formato plano para busca rápida
  async searchSupporters(query, limit = 10) {
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const { data: allSupporters } = await this.getSupporters();
    const searchTerm = query.toLowerCase();
    
    return allSupporters
      .filter(supporter => 
        supporter.name.toLowerCase().includes(searchTerm) ||
        supporter.cpf.includes(query) ||
        supporter.email.toLowerCase().includes(searchTerm)
      )
      .slice(0, limit)
      .map(supporter => ({
        id: supporter.id,
        name: supporter.name,
        cpf: supporter.cpf,
        hierarchicalRole: supporter.hierarchicalRole,
        neighborhood: supporter.neighborhood,
        city: supporter.city,
        status: supporter.status
      }));
  },

  // Função para validar CPF
  validateCPF(cpf) {
    if (!cpf) return false;
    
    // Remove caracteres não numéricos
    const cleanCPF = cpf.replace(/\D/g, '');
    
    // Verifica se tem 11 dígitos
    if (cleanCPF.length !== 11) return false;
    
    // Verifica se todos os dígitos são iguais
    if (/^(\d)\1{10}$/.test(cleanCPF)) return false;
    
    // Validação do algoritmo do CPF
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.charAt(9))) return false;
    
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.charAt(10))) return false;
    
    return true;
  },

  // Função para validar email
  validateEmail(email) {
    if (!email) return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  // Função para validar telefone
  validatePhone(phone) {
    if (!phone) return false;
    const cleanPhone = phone.replace(/\D/g, '');
    return cleanPhone.length >= 10 && cleanPhone.length <= 11;
  },

  // Função para validar data
  validateDate(dateString) {
    if (!dateString) return false;
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date);
  },

  // Função para validar CEP
  validateCEP(cep) {
    if (!cep) return false;
    const cleanCEP = cep.replace(/\D/g, '');
    return cleanCEP.length === 8;
  },

  // Função para validar função hierárquica
  validateHierarchicalRole(role) {
    if (!role) return false;
    const validRoles = hierarchicalRolesList.map(r => r.name);
    return validRoles.includes(role);
  },

  // Função para fazer parsing do CSV
  parseCSV(csvText) {
    const lines = csvText.split('\n').filter(line => line.trim());
    if (lines.length === 0) {
      throw new Error('Arquivo CSV vazio');
    }

    // Primeira linha deve ser o cabeçalho
    const headers = lines[0].split(',').map(header => header.trim().replace(/"/g, ''));
    
    // Mapear cabeçalhos esperados
    const expectedHeaders = {
      'nome': ['nome', 'name'],
      'cpf': ['cpf'],
      'email': ['email', 'e-mail'],
      'telefone': ['telefone', 'phone', 'celular'],
      'dataNascimento': ['data_nascimento', 'datanascimento', 'nascimento', 'birth_date'],
      'cep': ['cep'],
      'endereco': ['endereco', 'endereço', 'address'],
      'numero': ['numero', 'número', 'number'],
      'complemento': ['complemento', 'complement'],
      'bairro': ['bairro', 'neighborhood'],
      'cidade': ['cidade', 'city'],
      'estado': ['estado', 'uf', 'state'],
      'funcaoHierarquica': ['funcao_hierarquica', 'função_hierárquica', 'funcao', 'função', 'role', 'hierarchical_role']
    };

    // Mapear índices dos cabeçalhos
    const headerMap = {};
    Object.keys(expectedHeaders).forEach(key => {
      const possibleHeaders = expectedHeaders[key];
      const headerIndex = headers.findIndex(header => 
        possibleHeaders.some(possible => 
          header.toLowerCase().includes(possible.toLowerCase())
        )
      );
      if (headerIndex !== -1) {
        headerMap[key] = headerIndex;
      }
    });

    // Verificar se os campos obrigatórios estão presentes
    const requiredFields = ['nome', 'cpf', 'email'];
    const missingFields = requiredFields.filter(field => headerMap[field] === undefined);
    if (missingFields.length > 0) {
      throw new Error(`Campos obrigatórios não encontrados no CSV: ${missingFields.join(', ')}`);
    }

    // Processar dados
    const supporters = [];
    const errors = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(value => value.trim().replace(/"/g, ''));
      const supporter = {};
      const rowErrors = [];

      // Extrair dados baseado no mapeamento
      Object.keys(headerMap).forEach(field => {
        const index = headerMap[field];
        if (index !== undefined && values[index]) {
          supporter[field] = values[index];
        }
      });

      // Validações
      if (!supporter.nome) {
        rowErrors.push('Nome é obrigatório');
      }

      if (!supporter.cpf) {
        rowErrors.push('CPF é obrigatório');
      } else if (!this.validateCPF(supporter.cpf)) {
        rowErrors.push('CPF inválido');
      }

      if (!supporter.email) {
        rowErrors.push('Email é obrigatório');
      } else if (!this.validateEmail(supporter.email)) {
        rowErrors.push('Email inválido');
      }

      if (supporter.telefone && !this.validatePhone(supporter.telefone)) {
        rowErrors.push('Telefone inválido');
      }

      if (supporter.dataNascimento && !this.validateDate(supporter.dataNascimento)) {
        rowErrors.push('Data de nascimento inválida');
      }

      if (supporter.cep && !this.validateCEP(supporter.cep)) {
        rowErrors.push('CEP inválido');
      }

      if (supporter.funcaoHierarquica && !this.validateHierarchicalRole(supporter.funcaoHierarquica)) {
        rowErrors.push('Função hierárquica inválida');
      }

      if (rowErrors.length > 0) {
        errors.push({
          row: i + 1,
          data: supporter,
          errors: rowErrors
        });
      } else {
        supporters.push({
          ...supporter,
          status: 'Ativo',
          funcaoHierarquica: supporter.funcaoHierarquica || 'Apoiador'
        });
      }
    }

    return {
      supporters,
      errors,
      total: lines.length - 1,
      valid: supporters.length,
      invalid: errors.length
    };
  },

  // Função para processar importação em lote
  async importSupportersFromCSV(supporters, userRole, userId) {
    const results = {
      success: [],
      errors: [],
      total: supporters.length
    };

    for (let i = 0; i < supporters.length; i++) {
      const supporter = supporters[i];
      
      try {
        // Verificar se o usuário pode criar apoiadores com essa função hierárquica
        if (!canRegisterSupporters(userRole)) {
          results.errors.push({
            supporter,
            error: 'Usuário não tem permissão para criar apoiadores'
          });
          continue;
        }

        // Verificar se CPF já existe
        const { data: existingSupporters } = await this.getSupporters();
        const existingSupporter = existingSupporters.find(s => 
          s.cpf.replace(/\D/g, '') === supporter.cpf.replace(/\D/g, '')
        );

        if (existingSupporter) {
          results.errors.push({
            supporter,
            error: 'CPF já cadastrado no sistema'
          });
          continue;
        }

        // Criar apoiador
        const newSupporter = {
          ...supporter,
          id: Date.now() + Math.random(),
          createdBy: userId,
          createdAt: new Date().toISOString(),
          subordinateOf: userId
        };

        await this.createSupporter(newSupporter);
        results.success.push(newSupporter);

      } catch (error) {
        results.errors.push({
          supporter,
          error: error.message || 'Erro ao criar apoiador'
        });
      }
    }

    return results;
  },

  // Ativar apoiador e seus subordinados
  async activateWithSubordinates(supporterId, activateSubordinates = true) {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const supporter = mockSupporters.find(s => s.id === supporterId);
    if (!supporter) {
      throw new Error('Apoiador não encontrado');
    }

    // Buscar subordinados
    const subordinates = mockSupporters.filter(s => s.subordinateOf === supporterId);
    
    // Ativar subordinados se solicitado
    if (activateSubordinates) {
      subordinates.forEach(subordinate => {
        if (subordinate.status === 'inactive' || subordinate.status === 'pending') {
          subordinate.status = 'active';
          subordinate.updatedAt = new Date().toISOString();
        }
      });
    }

    // Ativar o apoiador principal
    supporter.status = 'active';
    supporter.updatedAt = new Date().toISOString();

    return {
      success: true,
      activatedSupporter: supporterId,
      activatedSubordinates: activateSubordinates ? subordinates.filter(s => s.status === 'active').map(s => s.id) : [],
      subordinatesCount: subordinates.length,
      message: `Apoiador ativado com sucesso. ${activateSubordinates ? `${subordinates.length} subordinados também foram ativados.` : ''} Contadores dos líderes foram atualizados.`
    };
  },

  // ===== FUNÇÕES LGPD =====

  // Atualizar status LGPD do apoiador
  async updateSupporterLGPDStatus(supporterId, lgpdData) {
    await delay(300);
    
    const index = mockSupporters.findIndex(s => s.id === parseInt(supporterId));
    if (index === -1) {
      throw new Error('Apoiador não encontrado');
    }

    const supporter = mockSupporters[index];
    
    // Atualizar dados LGPD
    mockSupporters[index] = {
      ...supporter,
      lgpdAccepted: lgpdData.accepted,
      lgpdDate: lgpdData.acceptedAt,
      lgpdAcceptanceId: lgpdData.acceptanceId,
      lgpdProofHash: lgpdData.proofHash,
      updatedAt: new Date().toISOString()
    };

    // Registrar no histórico
    await historyService.addEntry({
      type: 'supporter_lgpd_accepted',
      description: `LGPD aceito pelo apoiador ${supporter.name}`,
      details: {
        supporterId: supporter.id,
        supporterName: supporter.name,
        acceptanceId: lgpdData.acceptanceId,
        proofHash: lgpdData.proofHash,
        acceptedAt: lgpdData.acceptedAt
      }
    });

    return mockSupporters[index];
  },

  // Verificar se apoiador pode ser ativado (precisa ter aceito LGPD)
  async canActivateSupporter(supporterId) {
    await delay(200);
    
    const supporter = mockSupporters.find(s => s.id === parseInt(supporterId));
    if (!supporter) {
      throw new Error('Apoiador não encontrado');
    }

    return {
      canActivate: supporter.lgpdAccepted === true,
      reason: supporter.lgpdAccepted ? 'LGPD aceito' : 'LGPD não aceito',
      lgpdStatus: {
        accepted: supporter.lgpdAccepted,
        acceptedAt: supporter.lgpdDate,
        acceptanceId: supporter.lgpdAcceptanceId
      }
    };
  },

  // Ativar apoiador com validação LGPD
  async activateSupporterWithLGPDValidation(supporterId, activateSubordinates = false) {
    await delay(400);
    
    // Verificar se pode ativar
    const canActivate = await this.canActivateSupporter(supporterId);
    if (!canActivate.canActivate) {
      throw new Error('Apoiador não pode ser ativado: LGPD não aceito. É necessário que o apoiador aceite os termos LGPD antes da ativação.');
    }

    // Se pode ativar, usar a função de ativação existente
    return await this.activateSupporter(supporterId, activateSubordinates);
  },

  // Obter apoiadores pendentes de aceite LGPD
  async getSupportersPendingLGPD(filters = {}) {
    await delay(300);
    
    const { data: allSupporters } = await this.getSupporters(filters);
    
    // Filtrar apoiadores que não aceitaram LGPD
    const pendingLGPD = allSupporters.filter(supporter => 
      !supporter.lgpdAccepted && supporter.status !== 'inactive'
    );

    return {
      data: pendingLGPD,
      total: pendingLGPD.length,
      summary: {
        totalPending: pendingLGPD.length,
        byStatus: {
          pending: pendingLGPD.filter(s => s.status === 'pending').length,
          active: pendingLGPD.filter(s => s.status === 'active').length
        }
      }
    };
  },

  // Gerar token LGPD para apoiador
  async generateLGPDTokenForSupporter(supporterId) {
    await delay(200);
    
    const supporter = mockSupporters.find(s => s.id === parseInt(supporterId));
    if (!supporter) {
      throw new Error('Apoiador não encontrado');
    }

    if (supporter.lgpdAccepted) {
      throw new Error('Apoiador já aceitou os termos LGPD');
    }

    // Importar lgpdService dinamicamente para evitar dependência circular
    const { lgpdService } = await import('./lgpdService');
    
    const token = lgpdService.generateToken(supporterId);
    
    // Registrar no histórico
    await historyService.addEntry({
      type: 'lgpd_token_generated',
      description: `Token LGPD gerado para ${supporter.name}`,
      details: {
        supporterId: supporter.id,
        supporterName: supporter.name,
        token: token.substring(0, 10) + '...' // Apenas parte do token por segurança
      }
    });

    return {
      token,
      supporterId: supporter.id,
      supporterName: supporter.name,
      supporterEmail: supporter.email,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 dias
    };
  },

  // Obter estatísticas LGPD
  async getLGPDStatistics() {
    await delay(300);
    
    const { data: allSupporters } = await this.getSupporters();
    
    const total = allSupporters.length;
    const accepted = allSupporters.filter(s => s.lgpdAccepted).length;
    const pending = total - accepted;
    
    const byStatus = {
      active: {
        total: allSupporters.filter(s => s.status === 'active').length,
        lgpdAccepted: allSupporters.filter(s => s.status === 'active' && s.lgpdAccepted).length,
        lgpdPending: allSupporters.filter(s => s.status === 'active' && !s.lgpdAccepted).length
      },
      pending: {
        total: allSupporters.filter(s => s.status === 'pending').length,
        lgpdAccepted: allSupporters.filter(s => s.status === 'pending' && s.lgpdAccepted).length,
        lgpdPending: allSupporters.filter(s => s.status === 'pending' && !s.lgpdAccepted).length
      },
      inactive: {
        total: allSupporters.filter(s => s.status === 'inactive').length,
        lgpdAccepted: allSupporters.filter(s => s.status === 'inactive' && s.lgpdAccepted).length,
        lgpdPending: allSupporters.filter(s => s.status === 'inactive' && !s.lgpdAccepted).length
      }
    };

    return {
      total,
      accepted,
      pending,
      acceptanceRate: total > 0 ? Math.round((accepted / total) * 100) : 0,
      byStatus,
      criticalIssues: {
        activeSupportersWithoutLGPD: byStatus.active.lgpdPending,
        cannotBeActivated: allSupporters.filter(s => s.status === 'pending' && !s.lgpdAccepted).length
      }
    };
  }
};

export default supporterService;