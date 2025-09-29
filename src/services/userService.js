// Importar dados de usuários do authService
import { authService } from './authService';

// Função simples de hash (para demonstração - em produção usar bcrypt no backend)
const hashPassword = (password) => {
  const JWT_SECRET = 'apoiadores-jwt-secret-key-2024';
  return btoa(password + JWT_SECRET).replace(/[^a-zA-Z0-9]/g, '');
};

// Mock database com usuários
let mockUsers = [
  {
    id: 1,
    name: 'Administrador',
    email: 'admin@sistema.com',
    password: hashPassword('admin123'),
    role: 'admin',
    hierarchicalRole: 'Administrador',
    permissions: ['all'],
    active: true,
    createdAt: '2024-01-01T00:00:00Z',
    lastLogin: null
  },
  {
    id: 2,
    name: 'João Principal',
    email: 'principal@sistema.com',
    password: hashPassword('principal123'),
    role: 'principal',
    hierarchicalRole: 'Principal',
    permissions: ['manage_all_supporters', 'view_all_reports', 'manage_coordinators'],
    subordinateOf: null,
    active: true,
    createdAt: '2024-01-01T00:00:00Z',
    lastLogin: null
  },
  {
    id: 3,
    name: 'Maria Coordenadora Geral',
    email: 'coord.geral@sistema.com',
    password: hashPassword('coord123'),
    role: 'coordenador_geral',
    hierarchicalRole: 'Coordenador Geral',
    permissions: ['manage_regional_coordinators', 'view_regional_reports', 'manage_supporters'],
    subordinateOf: 2,
    active: true,
    createdAt: '2024-01-01T00:00:00Z',
    lastLogin: null
  },
  {
    id: 4,
    name: 'Pedro Coordenador Regional',
    email: 'coord.regional@sistema.com',
    password: hashPassword('regional123'),
    role: 'coordenador_regional',
    hierarchicalRole: 'Coordenador Regional',
    permissions: ['manage_leaders', 'view_local_reports', 'manage_local_supporters'],
    subordinateOf: 3,
    region: 'São Paulo - Zona Sul',
    active: true,
    createdAt: '2024-01-01T00:00:00Z',
    lastLogin: null
  },
  {
    id: 5,
    name: 'Ana Líder',
    email: 'lider@sistema.com',
    password: hashPassword('lider123'),
    role: 'lider',
    hierarchicalRole: 'Líder',
    permissions: ['manage_supporters', 'view_own_reports'],
    subordinateOf: 4,
    neighborhood: 'Vila Mariana',
    active: true,
    createdAt: '2024-01-01T00:00:00Z',
    lastLogin: null
  },
  {
    id: 6,
    name: 'Carlos Apoiador',
    email: 'apoiador@sistema.com',
    password: hashPassword('apoiador123'),
    role: 'apoiador',
    hierarchicalRole: 'Apoiador',
    permissions: ['view_own_data'],
    subordinateOf: 5,
    active: false,
    createdAt: '2024-01-01T00:00:00Z',
    lastLogin: null
  }
];

// Funções de permissão
export const canManageUsers = (userRole) => {
  return ['admin', 'principal', 'coordenador_geral'].includes(userRole);
};

export const canActivateDeactivateUser = (userRole, targetUserRole) => {
  // Admin pode gerenciar qualquer um
  if (userRole === 'admin') return true;
  
  // Principal pode gerenciar todos exceto admin
  if (userRole === 'principal') {
    return targetUserRole !== 'admin';
  }
  
  // Coordenador Geral pode gerenciar coordenadores regionais, líderes e apoiadores
  if (userRole === 'coordenador_geral') {
    return ['coordenador_regional', 'lider', 'apoiador'].includes(targetUserRole);
  }
  
  return false;
};

// Função para verificar se pode editar o principal
export const canEditPrincipal = (userRole, userId, targetUserId) => {
  // Apenas administradores podem editar o principal
  return userRole === 'admin';
};

// Função geral para verificar se pode editar um usuário
export const canEditUser = (userRole, targetUserRole, userId = null, targetUserId = null) => {
  // Se o usuário alvo é principal, usar a função específica
  if (targetUserRole === 'principal') {
    return canEditPrincipal(userRole, userId, targetUserId);
  }
  
  // Administradores podem editar qualquer usuário (exceto principal, já verificado acima)
  if (userRole === 'admin') {
    return true;
  }
  
  // Principal não pode editar ele mesmo nem administradores, mas pode editar todos os outros
  if (userRole === 'principal') {
    // Não pode editar ele mesmo
    if (userId === targetUserId) {
      return false;
    }
    // Não pode editar administradores
    if (targetUserRole === 'admin') {
      return false;
    }
    // Pode editar todos os outros (coordenadores, líderes, apoiadores)
    return ['coordenador_geral', 'coordenador_regional', 'lider', 'apoiador'].includes(targetUserRole);
  }
  
  // Coordenadores gerais podem editar coordenadores regionais, líderes e apoiadores
  if (userRole === 'coordenador_geral') {
    return ['coordenador_regional', 'lider', 'apoiador'].includes(targetUserRole);
  }
  
  // Coordenadores regionais podem editar líderes e apoiadores
  if (userRole === 'coordenador_regional') {
    return ['lider', 'apoiador'].includes(targetUserRole);
  }
  
  // Líderes podem editar apoiadores
  if (userRole === 'lider') {
    return targetUserRole === 'apoiador';
  }
  
  return false;
};

export const userService = {
  // Buscar todos os usuários
  async getUsers(filters = {}, currentUserRole = null) {
    await new Promise(resolve => setTimeout(resolve, 500)); // Simula delay da API
    
    let filteredUsers = [...mockUsers];
    
    // Filtrar administrador se o usuário logado não for admin
    if (currentUserRole !== 'admin') {
      filteredUsers = filteredUsers.filter(user => user.role !== 'admin');
    }
    
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filteredUsers = filteredUsers.filter(user => 
        user.name.toLowerCase().includes(searchTerm) ||
        user.email.toLowerCase().includes(searchTerm) ||
        user.hierarchicalRole.toLowerCase().includes(searchTerm)
      );
    }
    
    if (filters.role) {
      filteredUsers = filteredUsers.filter(user => user.role === filters.role);
    }
    
    if (filters.active !== undefined) {
      filteredUsers = filteredUsers.filter(user => user.active === filters.active);
    }
    
    return {
      data: filteredUsers,
      total: filteredUsers.length
    };
  },

  // Buscar usuário por ID
  async getUserById(id) {
    await new Promise(resolve => setTimeout(resolve, 200));
    const user = mockUsers.find(u => u.id === parseInt(id));
    if (!user) {
      throw new Error('Usuário não encontrado');
    }
    return user;
  },

  // Ativar/Desativar usuário
  async toggleUserStatus(id, active) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const userIndex = mockUsers.findIndex(u => u.id === parseInt(id));
    if (userIndex === -1) {
      throw new Error('Usuário não encontrado');
    }
    
    mockUsers[userIndex] = {
      ...mockUsers[userIndex],
      active: active,
      updatedAt: new Date().toISOString()
    };
    
    // Sincronizar com authService - atualizar o status no sistema de autenticação
    try {
      const { mockUsers: authUsers } = await import('./authService.js');
      const authUserIndex = authUsers.findIndex(u => u.id === parseInt(id));
      if (authUserIndex !== -1) {
        authUsers[authUserIndex].active = active;
      }
    } catch (error) {
      console.warn('Erro ao sincronizar com authService:', error);
    }
    
    return mockUsers[userIndex];
  },

  // Criar novo usuário
  async createUser(userData) {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Verificar se email já existe
    const existingUser = mockUsers.find(u => u.email === userData.email);
    if (existingUser) {
      throw new Error('E-mail já está em uso');
    }
    
    const newUser = {
      id: Math.max(...mockUsers.map(u => u.id)) + 1,
      ...userData,
      password: hashPassword(userData.password || '123456'),
      createdAt: new Date().toISOString(),
      lastLogin: null
    };
    
    mockUsers.push(newUser);
    return newUser;
  },

  // Atualizar usuário
  async updateUser(id, userData, currentUserRole = null, currentUserId = null) {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const userIndex = mockUsers.findIndex(u => u.id === parseInt(id));
    if (userIndex === -1) {
      throw new Error('Usuário não encontrado');
    }

    const targetUser = mockUsers[userIndex];
    
    // Verificar permissão para editar o usuário
    if (currentUserRole && !canEditUser(currentUserRole, targetUser.role, currentUserId, parseInt(id))) {
      if (targetUser.role === 'principal') {
        throw new Error('Apenas administradores podem editar o cadastro do Principal');
      }
      if (currentUserRole === 'principal' && currentUserId === parseInt(id)) {
        throw new Error('O Principal não pode editar seu próprio cadastro');
      }
      if (currentUserRole === 'principal' && targetUser.role === 'admin') {
        throw new Error('O Principal não pode editar administradores');
      }
      throw new Error('Você não tem permissão para editar este usuário');
    }
    
    // Verificar se email já existe (exceto para o próprio usuário)
    if (userData.email) {
      const existingUser = mockUsers.find(u => u.email === userData.email && u.id !== parseInt(id));
      if (existingUser) {
        throw new Error('E-mail já está em uso');
      }
    }
    
    mockUsers[userIndex] = {
      ...mockUsers[userIndex],
      ...userData,
      updatedAt: new Date().toISOString()
    };
    
    return mockUsers[userIndex];
  },

  // Deletar usuário
  async deleteUser(id) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const userIndex = mockUsers.findIndex(u => u.id === parseInt(id));
    if (userIndex === -1) {
      throw new Error('Usuário não encontrado');
    }
    
    // Não permitir deletar admin principal
    if (mockUsers[userIndex].role === 'admin' && mockUsers[userIndex].id === 1) {
      throw new Error('Não é possível deletar o administrador principal');
    }
    
    mockUsers.splice(userIndex, 1);
    return { success: true };
  },

  // Resetar senha do usuário
  async resetUserPassword(id, newPassword = '123456') {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const userIndex = mockUsers.findIndex(u => u.id === parseInt(id));
    if (userIndex === -1) {
      throw new Error('Usuário não encontrado');
    }
    
    mockUsers[userIndex] = {
      ...mockUsers[userIndex],
      password: hashPassword(newPassword),
      updatedAt: new Date().toISOString()
    };
    
    return { success: true, newPassword };
  },

  // Obter estatísticas de usuários
  async getUserStatistics(currentUserRole = null) {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    // Filtrar administrador se o usuário logado não for admin
    let filteredUsers = [...mockUsers];
    if (currentUserRole !== 'admin') {
      filteredUsers = filteredUsers.filter(user => user.role !== 'admin');
    }
    
    const total = filteredUsers.length;
    const active = filteredUsers.filter(u => u.active).length;
    const inactive = total - active;
    
    const byRole = filteredUsers.reduce((acc, user) => {
      acc[user.hierarchicalRole] = (acc[user.hierarchicalRole] || 0) + 1;
      return acc;
    }, {});
    
    return {
      total,
      active,
      inactive,
      byRole
    };
  }
};

export default userService;