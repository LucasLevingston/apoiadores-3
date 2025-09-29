// Configurações de segurança (simplificadas para browser)
const JWT_SECRET = 'apoiadores-jwt-secret-key-2024';

// Função simples de hash (para demonstração - em produção usar bcrypt no backend)
const hashPassword = (password) => {
  // Simulação de hash usando btoa (base64)
  return btoa(password + JWT_SECRET).replace(/[^a-zA-Z0-9]/g, '');
};

// Função simples de geração de token (para demonstração)
const generateToken = (payload) => {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadEncoded = btoa(JSON.stringify({
    ...payload,
    exp: Date.now() + (24 * 60 * 60 * 1000) // 24 horas
  }));
  const signature = btoa(header + '.' + payloadEncoded + JWT_SECRET);
  
  return `${header}.${payloadEncoded}.${signature}`;
};

// Função simples de validação de token
const validateToken = (token) => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Token inválido');
    }
    
    const payload = JSON.parse(atob(parts[1]));
    
    if (payload.exp < Date.now()) {
      throw new Error('Token expirado');
    }
    
    return payload;
  } catch (error) {
    throw new Error('Token inválido');
  }
};

// Mock database para solicitações de cadastro
const mockRegistrationRequests = [
  // Exemplo de solicitação pendente
  {
    id: 1,
    cpf: '98765432100',
    name: 'Carlos Apoiador',
    email: 'carlos@email.com',
    phone: '(11) 99999-9999',
    supporterId: 100,
    approverId: 5, // Ana Líder
    status: 'pending',
    createdAt: '2024-01-15T10:00:00Z',
    approvedAt: null,
    rejectedAt: null,
    approverComments: ''
  }
];

// Mock database com usuários e senhas criptografadas
const mockUsers = [
  {
    id: 1,
    name: 'Administrador',
    email: 'admin@sistema.com',
    password: hashPassword('admin123'), // Senha: admin123
    cpf: '12345678901',
    role: 'admin',
    permissions: ['all'],
    active: true,
    createdAt: '2024-01-01T00:00:00Z',
    lastLogin: null
  },
  {
    id: 2,
    name: 'João Principal',
    email: 'principal@sistema.com',
    password: hashPassword('principal123'), // Senha: principal123
    cpf: '23456789012',
    role: 'principal',
    hierarchicalRole: 'Principal',
    permissions: ['manage_all_supporters', 'view_all_reports', 'manage_coordinators'],
    active: true,
    createdAt: '2024-01-01T00:00:00Z',
    lastLogin: null
  },
  {
    id: 3,
    name: 'Maria Coordenadora Geral',
    email: 'coord.geral@sistema.com',
    password: hashPassword('coord123'), // Senha: coord123
    cpf: '34567890123',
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
    password: hashPassword('regional123'), // Senha: regional123
    cpf: '45678901234',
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
    password: hashPassword('lider123'), // Senha: lider123
    cpf: '56789012345',
    role: 'lider',
    hierarchicalRole: 'Líder',
    permissions: ['manage_supporters', 'view_own_reports'],
    subordinateOf: 4,
    neighborhood: 'Vila Mariana',
    active: true,
    createdAt: '2024-01-01T00:00:00Z',
    lastLogin: null
  }
];

// Simular delay de rede
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Funções de criptografia simplificadas (para demonstração)
const encryptData = (data) => {
  // Simulação simples de criptografia usando base64
  return btoa(JSON.stringify(data));
};

const decryptData = (encryptedData) => {
  try {
    return JSON.parse(atob(encryptedData));
  } catch (error) {
    return null;
  }
};

export const authService = {
  // Login do usuário
  async login(email, password) {
    await delay(800); // Simular delay de rede
    
    if (!email || !password) {
      throw new Error('Email e senha são obrigatórios');
    }

    const user = mockUsers.find(u => u.email === email && u.active);
    
    if (!user) {
      throw new Error('Usuário não encontrado ou inativo');
    }

    const hashedPassword = hashPassword(password);
    
    if (user.password !== hashedPassword) {
      throw new Error('Senha incorreta');
    }

    // Atualizar último login
    user.lastLogin = new Date().toISOString();

    // Gerar token
    const tokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      permissions: user.permissions
    };
    const token = generateToken(tokenPayload);

    // Dados do usuário (sem senha)
    const userData = {
      id: user.id,
      name: user.name,
      email: user.email,
      cpf: user.cpf,
      role: user.role,
      hierarchicalRole: user.hierarchicalRole,
      permissions: user.permissions,
      subordinateOf: user.subordinateOf,
      region: user.region,
      neighborhood: user.neighborhood,
      lastLogin: user.lastLogin
    };

    return {
      user: userData,
      token,
      expiresIn: 24 * 60 * 60 * 1000 // 24 horas em ms
    };
  },

  // Validar token e obter usuário
  async validateSession(token) {
    try {
      console.log('🔍 [AUTH] Iniciando validação de sessão...');
      await delay(200);
      
      if (!token) {
        console.log('❌ [AUTH] Token não fornecido');
        throw new Error('Token não fornecido');
      }

      console.log('🔑 [AUTH] Token recebido:', token.substring(0, 20) + '...');
      const decoded = validateToken(token);
      
      if (!decoded) {
        console.log('❌ [AUTH] Token inválido ou expirado');
        throw new Error('Token inválido ou expirado');
      }

      console.log('👤 [AUTH] UserId decodificado:', decoded.id);
      const user = mockUsers.find(u => u.id === decoded.id);
      
      if (!user) {
        console.log('❌ [AUTH] Usuário não encontrado para ID:', decoded.id);
        throw new Error('Usuário não encontrado');
      }

      console.log('👤 [AUTH] Usuário encontrado:', user.name, '- Status ativo:', user.active);

      if (!user.active) {
        console.log('🚫 [AUTH] Usuário inativo detectado! Rejeitando sessão para:', user.name);
        throw new Error('Usuário inativo');
      }

      console.log('✅ [AUTH] Validação de sessão bem-sucedida para:', user.name);

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        cpf: user.cpf,
        role: user.role,
        permissions: user.permissions,
        subordinateOf: user.subordinateOf,
        region: user.region,
        neighborhood: user.neighborhood,
        lastLogin: user.lastLogin
      };
    } catch (error) {
      console.log('💥 [AUTH] Erro na validação da sessão:', error.message);
      throw new Error(`Erro na validação da sessão: ${error.message}`);
    }
  },

  // Alterar senha
  async changePassword(userId, currentPassword, newPassword) {
    await delay(600);
    
    const user = mockUsers.find(u => u.id === userId);
    
    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    const currentHashedPassword = hashPassword(currentPassword);
    
    if (user.password !== currentHashedPassword) {
      throw new Error('Senha atual incorreta');
    }

    if (newPassword.length < 6) {
      throw new Error('Nova senha deve ter pelo menos 6 caracteres');
    }

    // Atualizar senha
    user.password = hashPassword(newPassword);
    
    return { success: true, message: 'Senha alterada com sucesso' };
  },

  // Obter informações do usuário
  async getUserInfo(userId) {
    await delay(300);
    
    const user = mockUsers.find(u => u.id === userId && u.active);
    
    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      cpf: user.cpf,
      role: user.role,
      permissions: user.permissions,
      subordinateOf: user.subordinateOf,
      region: user.region,
      neighborhood: user.neighborhood,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin
    };
  },

  // Verificar permissão
  hasPermission(userPermissions, requiredPermission) {
    if (!userPermissions || !Array.isArray(userPermissions)) {
      return false;
    }
    
    return userPermissions.includes('all') || userPermissions.includes(requiredPermission);
  },

  // Verificar se pode acessar role
  canAccessRole(userRole, requiredRole) {
    const roleHierarchy = {
      'admin': 5,
      'principal': 4,
      'coordenador_geral': 3,
      'coordenador_regional': 2,
      'lider': 1,
      'apoiador': 0
    };

    const userLevel = roleHierarchy[userRole] || 0;
    const requiredLevel = roleHierarchy[requiredRole] || 0;

    return userLevel >= requiredLevel;
  },

  // Logout (limpar dados locais)
  async logout() {
    await delay(200);
    
    // Em uma implementação real, invalidaria o token no servidor
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
    
    return { success: true };
  },

  // Recuperar senha (mock)
  async forgotPassword(email) {
    await delay(1000);
    
    const user = mockUsers.find(u => u.email === email && u.active);
    
    if (!user) {
      // Por segurança, não revelar se o email existe
      return { success: true, message: 'Se o email existir, você receberá instruções para redefinir a senha' };
    }

    // Simular envio de email
    console.log(`Email de recuperação enviado para: ${email}`);
    
    return { success: true, message: 'Instruções enviadas para seu email' };
  },

  // Obter usuários subordinados
  async getSubordinateUsers(userId) {
    await delay(400);
    
    return mockUsers
      .filter(u => u.subordinateOf === userId && u.active)
      .map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        region: u.region,
        neighborhood: u.neighborhood,
        createdAt: u.createdAt,
        lastLogin: u.lastLogin
      }));
  },

  // Verificar função do apoiador por CPF
  async checkSupporterRole(cpf) {
    await delay(500);
    
    if (!cpf) {
      throw new Error('CPF é obrigatório');
    }

    // Buscar no supporterService (simulando busca na base de apoiadores)
    const { supporterService } = await import('./supporterService');
    const supporters = await supporterService.getAllSupporters();
    
    const supporter = supporters.find(s => s.cpf === cpf);
    
    if (!supporter) {
      return { exists: false, hasRole: false };
    }

    // Verificar se tem função hierárquica (não é apenas "Apoiador")
    const hasRole = supporter.hierarchicalRole && 
                   supporter.hierarchicalRole !== 'Apoiador' &&
                   ['Principal', 'Coordenador Geral', 'Coordenador Regional', 'Líder'].includes(supporter.hierarchicalRole);

    return {
      exists: true,
      hasRole,
      supporter: {
        id: supporter.id,
        name: supporter.name,
        cpf: supporter.cpf,
        hierarchicalRole: supporter.hierarchicalRole,
        subordinateOf: supporter.subordinateOf,
        region: supporter.region,
        neighborhood: supporter.neighborhood
      }
    };
  },

  // Criar solicitação de cadastro para apoiadores sem função
  async createRegistrationRequest(supporterData) {
    await delay(800);
    
    const { cpf, name, email, phone } = supporterData;
    
    if (!cpf || !name || !email) {
      throw new Error('CPF, nome e email são obrigatórios');
    }

    // Verificar se já existe solicitação pendente
    const existingRequest = mockRegistrationRequests.find(r => 
      r.cpf === cpf && r.status === 'pending'
    );
    
    if (existingRequest) {
      throw new Error('Já existe uma solicitação pendente para este CPF');
    }

    // Buscar apoiador para determinar aprovador
    const roleCheck = await this.checkSupporterRole(cpf);
    
    if (!roleCheck.exists) {
      throw new Error('CPF não encontrado na base de apoiadores');
    }

    if (roleCheck.hasRole) {
      throw new Error('Este apoiador já possui função e pode se cadastrar diretamente');
    }

    // Determinar quem deve aprovar
    let approverId = null;
    const supporter = roleCheck.supporter;
    
    if (supporter.subordinateOf) {
      approverId = supporter.subordinateOf;
    } else {
      // Se não tem líder direto, buscar coordenador da região ou coordenador geral
      const { supporterService } = await import('./supporterService');
      const supporters = await supporterService.getAllSupporters();
      
      // Buscar coordenador regional da mesma região
      const regionalCoordinator = supporters.find(s => 
        s.hierarchicalRole === 'Coordenador Regional' && 
        s.region === supporter.region
      );
      
      if (regionalCoordinator) {
        approverId = regionalCoordinator.id;
      } else {
        // Buscar coordenador geral
        const generalCoordinator = supporters.find(s => 
          s.hierarchicalRole === 'Coordenador Geral'
        );
        approverId = generalCoordinator?.id || 2; // Fallback para Principal
      }
    }

    const newRequest = {
      id: Date.now(),
      cpf,
      name,
      email,
      phone: phone || '',
      supporterId: supporter.id,
      approverId,
      status: 'pending',
      createdAt: new Date().toISOString(),
      approvedAt: null,
      rejectedAt: null,
      approverComments: ''
    };

    mockRegistrationRequests.push(newRequest);
    
    return {
      success: true,
      requestId: newRequest.id,
      message: 'Solicitação enviada para aprovação'
    };
  },

  // Cadastro direto para apoiadores com função
  async registerWithRole(userData) {
    await delay(800);
    
    const { cpf, email, password, confirmPassword } = userData;
    
    if (!cpf || !email || !password || !confirmPassword) {
      throw new Error('Todos os campos são obrigatórios');
    }

    if (password !== confirmPassword) {
      throw new Error('Senhas não conferem');
    }

    if (password.length < 6) {
      throw new Error('Senha deve ter pelo menos 6 caracteres');
    }

    // Verificar função
    const roleCheck = await this.checkSupporterRole(cpf);
    
    if (!roleCheck.exists) {
      throw new Error('CPF não encontrado na base de apoiadores');
    }

    if (!roleCheck.hasRole) {
      throw new Error('Este apoiador não possui função e precisa de aprovação');
    }

    // Verificar se já existe usuário com este email
    const existingUser = mockUsers.find(u => u.email === email);
    if (existingUser) {
      throw new Error('Já existe um usuário com este email');
    }

    // Criar novo usuário
    const supporter = roleCheck.supporter;
    const newUser = {
      id: Date.now(),
      name: supporter.name,
      email,
      password: hashPassword(password),
      cpf,
      role: supporter.hierarchicalRole.toLowerCase().replace(/\s+/g, '_'),
      hierarchicalRole: supporter.hierarchicalRole,
      permissions: this.getRolePermissions(supporter.hierarchicalRole),
      subordinateOf: supporter.subordinateOf,
      region: supporter.region,
      neighborhood: supporter.neighborhood,
      active: true,
      createdAt: new Date().toISOString(),
      lastLogin: null
    };

    mockUsers.push(newUser);
    
    return {
      success: true,
      message: 'Conta criada com sucesso',
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.hierarchicalRole
      }
    };
  },

  // Obter permissões baseadas na função
  getRolePermissions(hierarchicalRole) {
    switch (hierarchicalRole) {
      case 'Principal':
        return ['manage_all_supporters', 'view_all_reports', 'manage_coordinators'];
      case 'Coordenador Geral':
        return ['manage_regional_coordinators', 'view_regional_reports', 'manage_supporters'];
      case 'Coordenador Regional':
        return ['manage_leaders', 'view_local_reports', 'manage_local_supporters'];
      case 'Líder':
        return ['manage_supporters', 'view_own_reports'];
      default:
        return ['view_own_data'];
    }
  },

  // Obter solicitações pendentes para aprovação
  async getPendingRequests(userId) {
    await delay(300);
    
    return mockRegistrationRequests
      .filter(r => r.approverId === userId && r.status === 'pending')
      .map(r => ({
        id: r.id,
        name: r.name,
        email: r.email,
        phone: r.phone,
        cpf: r.cpf,
        createdAt: r.createdAt,
        status: r.status
      }));
  },

  // Aprovar solicitação de cadastro
  async approveRegistrationRequest(requestId, approverId, comments = '') {
    await delay(800);
    
    const request = mockRegistrationRequests.find(r => r.id === requestId);
    
    if (!request) {
      throw new Error('Solicitação não encontrada');
    }

    if (request.approverId !== approverId) {
      throw new Error('Você não tem permissão para aprovar esta solicitação');
    }

    if (request.status !== 'pending') {
      throw new Error('Esta solicitação já foi processada');
    }

    // Verificar se já existe usuário com este email
    const existingUser = mockUsers.find(u => u.email === request.email);
    if (existingUser) {
      throw new Error('Já existe um usuário com este email');
    }

    // Buscar dados do apoiador
    const roleCheck = await this.checkSupporterRole(request.cpf);
    
    if (!roleCheck.exists) {
      throw new Error('Apoiador não encontrado');
    }

    // Criar usuário com senha temporária
    const supporter = roleCheck.supporter;
    const tempPassword = this.generateTempPassword();
    
    const newUser = {
      id: Date.now(),
      name: supporter.name,
      email: request.email,
      password: hashPassword(tempPassword),
      cpf: request.cpf,
      role: 'apoiador',
      hierarchicalRole: 'Apoiador',
      permissions: ['view_own_data'],
      subordinateOf: supporter.subordinateOf,
      region: supporter.region,
      neighborhood: supporter.neighborhood,
      active: true,
      needsPasswordChange: true,
      createdAt: new Date().toISOString(),
      lastLogin: null
    };

    mockUsers.push(newUser);

    // Atualizar solicitação
    request.status = 'approved';
    request.approvedAt = new Date().toISOString();
    request.approverComments = comments;

    return {
      success: true,
      message: 'Solicitação aprovada com sucesso',
      tempPassword,
      userEmail: request.email
    };
  },

  // Rejeitar solicitação de cadastro
  async rejectRegistrationRequest(requestId, approverId, comments = '') {
    await delay(500);
    
    const request = mockRegistrationRequests.find(r => r.id === requestId);
    
    if (!request) {
      throw new Error('Solicitação não encontrada');
    }

    if (request.approverId !== approverId) {
      throw new Error('Você não tem permissão para rejeitar esta solicitação');
    }

    if (request.status !== 'pending') {
      throw new Error('Esta solicitação já foi processada');
    }

    // Atualizar solicitação
    request.status = 'rejected';
    request.rejectedAt = new Date().toISOString();
    request.approverComments = comments;

    return {
      success: true,
      message: 'Solicitação rejeitada'
    };
  },

  // Gerar senha temporária
  generateTempPassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let password = '';
    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  },

  // Alterar senha (para usuários que precisam trocar senha temporária)
  async changePassword(userId, currentPassword, newPassword) {
    await delay(500);
    
    const user = mockUsers.find(u => u.id === userId);
    
    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    if (user.password !== hashPassword(currentPassword)) {
      throw new Error('Senha atual incorreta');
    }

    if (newPassword.length < 6) {
      throw new Error('Nova senha deve ter pelo menos 6 caracteres');
    }

    user.password = hashPassword(newPassword);
    user.needsPasswordChange = false;

    return {
      success: true,
      message: 'Senha alterada com sucesso'
    };
  },

  // Criptografar dados sensíveis para armazenamento (simplificado)
  encryptSensitiveData: encryptData,
  
  // Descriptografar dados sensíveis (simplificado)
  decryptSensitiveData: decryptData
};

// Exportar mockUsers para permitir sincronização com userService
export { mockUsers };

export default authService;