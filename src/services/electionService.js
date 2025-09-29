// Serviço para gerenciar informações da eleição
// Apenas administradores podem modificar essas informações

// Dados mock da eleição (em produção, isso viria de uma API/banco de dados)
let electionData = {
  id: 1,
  title: 'Eleições 2026 - Deputado Estadual - Clodoaldo',
  year: 2026,
  position: 'Deputado Estadual',
  candidate: 'Clodoaldo',
  isActive: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  updatedBy: null
};

// Verificar se o usuário pode gerenciar informações da eleição
export const canManageElection = (userRole) => {
  return userRole === 'admin';
};

export const electionService = {
  // Obter informações da eleição atual
  async getElectionInfo() {
    await new Promise(resolve => setTimeout(resolve, 200));
    return {
      success: true,
      data: electionData
    };
  },

  // Atualizar informações da eleição (apenas admin)
  async updateElectionInfo(newData, userRole, userId) {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Verificar permissão
    if (!canManageElection(userRole)) {
      throw new Error('Apenas administradores podem alterar as informações da eleição');
    }

    // Validações
    if (!newData.title || !newData.title.trim()) {
      throw new Error('Título da eleição é obrigatório');
    }

    if (newData.title.trim().length > 200) {
      throw new Error('Título da eleição não pode ter mais de 200 caracteres');
    }

    // Atualizar dados
    electionData = {
      ...electionData,
      ...newData,
      title: newData.title.trim(),
      updatedAt: new Date().toISOString(),
      updatedBy: userId
    };

    return {
      success: true,
      data: electionData,
      message: 'Informações da eleição atualizadas com sucesso'
    };
  },

  // Ativar/desativar exibição da eleição
  async toggleElectionDisplay(userRole, userId) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    // Verificar permissão
    if (!canManageElection(userRole)) {
      throw new Error('Apenas administradores podem alterar a exibição da eleição');
    }

    electionData = {
      ...electionData,
      isActive: !electionData.isActive,
      updatedAt: new Date().toISOString(),
      updatedBy: userId
    };

    return {
      success: true,
      data: electionData,
      message: `Exibição da eleição ${electionData.isActive ? 'ativada' : 'desativada'} com sucesso`
    };
  },

  // Resetar para dados padrão (apenas admin)
  async resetElectionInfo(userRole, userId) {
    await new Promise(resolve => setTimeout(resolve, 400));
    
    // Verificar permissão
    if (!canManageElection(userRole)) {
      throw new Error('Apenas administradores podem resetar as informações da eleição');
    }

    electionData = {
      id: 1,
      title: 'Eleições 2026 - Deputado Estadual - Clodoaldo',
      year: 2026,
      position: 'Deputado Estadual',
      candidate: 'Clodoaldo',
      isActive: true,
      createdAt: electionData.createdAt,
      updatedAt: new Date().toISOString(),
      updatedBy: userId
    };

    return {
      success: true,
      data: electionData,
      message: 'Informações da eleição resetadas para o padrão'
    };
  },

  // Obter histórico de alterações (simulado)
  async getElectionHistory() {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    // Em produção, isso viria de um log de auditoria
    return {
      success: true,
      data: [
        {
          id: 1,
          action: 'Criação',
          title: 'Eleições 2026 - Deputado Estadual - Clodoaldo',
          timestamp: electionData.createdAt,
          userId: 1,
          userName: 'Administrador'
        },
        {
          id: 2,
          action: 'Atualização',
          title: electionData.title,
          timestamp: electionData.updatedAt,
          userId: electionData.updatedBy,
          userName: 'Administrador'
        }
      ]
    };
  }
};

export default electionService;