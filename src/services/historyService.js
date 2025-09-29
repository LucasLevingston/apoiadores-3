// Serviço para gerenciar histórico de alterações dos apoiadores

// Mock data para histórico de alterações
const mockHistory = [
  {
    id: '1',
    supporterId: '1',
    action: 'create',
    description: 'Apoiador cadastrado no sistema',
    changes: {
      name: { old: null, new: 'João Silva' },
      role: { old: null, new: 'Apoiador' },
      status: { old: null, new: 'active' }
    },
    performedBy: {
      id: '1',
      name: 'Admin Sistema',
      role: 'Administrador'
    },
    timestamp: new Date('2024-01-15T10:30:00'),
    metadata: {
      ip: '192.168.1.100',
      userAgent: 'Mozilla/5.0...'
    }
  },
  {
    id: '2',
    supporterId: '1',
    action: 'update',
    description: 'Dados pessoais atualizados',
    changes: {
      phone: { old: '(11) 99999-9999', new: '(11) 88888-8888' },
      email: { old: 'joao@email.com', new: 'joao.silva@email.com' }
    },
    performedBy: {
      id: '2',
      name: 'Maria Santos',
      role: 'Coordenador Geral'
    },
    timestamp: new Date('2024-01-20T14:15:00'),
    metadata: {
      ip: '192.168.1.101',
      userAgent: 'Mozilla/5.0...'
    }
  },
  {
    id: '3',
    supporterId: '2',
    action: 'subordination_change',
    description: 'Subordinação alterada',
    changes: {
      subordinateOf: { 
        old: { id: '1', name: 'João Silva' }, 
        new: { id: '3', name: 'Carlos Oliveira' } 
      }
    },
    performedBy: {
      id: '1',
      name: 'Admin Sistema',
      role: 'Administrador'
    },
    timestamp: new Date('2024-01-25T09:45:00'),
    metadata: {
      ip: '192.168.1.100',
      userAgent: 'Mozilla/5.0...'
    }
  },
  {
    id: '4',
    supporterId: '3',
    action: 'inactivate',
    description: 'Apoiador inativado',
    changes: {
      status: { old: 'active', new: 'inactive' },
      inactivationReason: { old: null, new: 'Mudança de cidade' }
    },
    performedBy: {
      id: '2',
      name: 'Maria Santos',
      role: 'Coordenador Geral'
    },
    timestamp: new Date('2024-01-30T16:20:00'),
    metadata: {
      ip: '192.168.1.101',
      userAgent: 'Mozilla/5.0...'
    }
  }
];

// Tipos de ações disponíveis
export const ACTION_TYPES = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  INACTIVATE: 'inactivate',
  REACTIVATE: 'reactivate',
  SUBORDINATION_CHANGE: 'subordination_change',
  ROLE_CHANGE: 'role_change',
  BULK_DELETE: 'bulk_delete',
  BULK_INACTIVATE: 'bulk_inactivate',
  REALLOCATION: 'reallocation'
};

// Labels para os tipos de ação
export const ACTION_LABELS = {
  [ACTION_TYPES.CREATE]: 'Cadastro',
  [ACTION_TYPES.UPDATE]: 'Atualização',
  [ACTION_TYPES.DELETE]: 'Exclusão',
  [ACTION_TYPES.INACTIVATE]: 'Inativação',
  [ACTION_TYPES.REACTIVATE]: 'Reativação',
  [ACTION_TYPES.SUBORDINATION_CHANGE]: 'Alteração de Subordinação',
  [ACTION_TYPES.ROLE_CHANGE]: 'Alteração de Função',
  [ACTION_TYPES.BULK_DELETE]: 'Exclusão em Massa',
  [ACTION_TYPES.BULK_INACTIVATE]: 'Inativação em Massa',
  [ACTION_TYPES.REALLOCATION]: 'Realocação'
};

class HistoryService {
  // Buscar histórico de um apoiador específico
  async getSupporterHistory(supporterId, options = {}) {
    try {
      // Simular delay da API
      await new Promise(resolve => setTimeout(resolve, 300));

      let history = mockHistory.filter(entry => entry.supporterId === supporterId);

      // Aplicar filtros
      if (options.actionType) {
        history = history.filter(entry => entry.action === options.actionType);
      }

      if (options.dateFrom) {
        history = history.filter(entry => entry.timestamp >= new Date(options.dateFrom));
      }

      if (options.dateTo) {
        history = history.filter(entry => entry.timestamp <= new Date(options.dateTo));
      }

      if (options.performedBy) {
        history = history.filter(entry => 
          entry.performedBy.id === options.performedBy ||
          entry.performedBy.name.toLowerCase().includes(options.performedBy.toLowerCase())
        );
      }

      // Ordenar por data (mais recente primeiro)
      history.sort((a, b) => b.timestamp - a.timestamp);

      // Paginação
      const page = options.page || 0;
      const limit = options.limit || 10;
      const startIndex = page * limit;
      const endIndex = startIndex + limit;

      return {
        data: history.slice(startIndex, endIndex),
        total: history.length,
        page,
        limit,
        totalPages: Math.ceil(history.length / limit)
      };
    } catch (error) {
      throw new Error('Erro ao buscar histórico do apoiador');
    }
  }

  // Buscar histórico geral (todos os apoiadores)
  async getGeneralHistory(options = {}) {
    try {
      await new Promise(resolve => setTimeout(resolve, 300));

      let history = [...mockHistory];

      // Aplicar filtros
      if (options.actionType) {
        history = history.filter(entry => entry.action === options.actionType);
      }

      if (options.supporterId) {
        history = history.filter(entry => entry.supporterId === options.supporterId);
      }

      if (options.dateFrom) {
        history = history.filter(entry => entry.timestamp >= new Date(options.dateFrom));
      }

      if (options.dateTo) {
        history = history.filter(entry => entry.timestamp <= new Date(options.dateTo));
      }

      if (options.performedBy) {
        history = history.filter(entry => 
          entry.performedBy.id === options.performedBy ||
          entry.performedBy.name.toLowerCase().includes(options.performedBy.toLowerCase())
        );
      }

      // Ordenar por data (mais recente primeiro)
      history.sort((a, b) => b.timestamp - a.timestamp);

      // Paginação
      const page = options.page || 0;
      const limit = options.limit || 20;
      const startIndex = page * limit;
      const endIndex = startIndex + limit;

      return {
        data: history.slice(startIndex, endIndex),
        total: history.length,
        page,
        limit,
        totalPages: Math.ceil(history.length / limit)
      };
    } catch (error) {
      throw new Error('Erro ao buscar histórico geral');
    }
  }

  // Registrar uma nova entrada no histórico
  async logAction(actionData) {
    try {
      const newEntry = {
        id: Date.now().toString(),
        supporterId: actionData.supporterId,
        action: actionData.action,
        description: actionData.description,
        changes: actionData.changes || {},
        performedBy: actionData.performedBy,
        timestamp: new Date(),
        metadata: {
          ip: actionData.ip || 'unknown',
          userAgent: actionData.userAgent || 'unknown'
        }
      };

      // Em uma implementação real, isso seria enviado para a API
      mockHistory.unshift(newEntry);

      return newEntry;
    } catch (error) {
      throw new Error('Erro ao registrar ação no histórico');
    }
  }

  // Exportar histórico para CSV
  async exportHistoryToCSV(options = {}) {
    try {
      const historyData = await this.getGeneralHistory({ ...options, limit: 1000 });
      
      const csvHeaders = [
        'Data/Hora',
        'Apoiador ID',
        'Ação',
        'Descrição',
        'Realizado por',
        'Função',
        'Alterações'
      ];

      const csvRows = historyData.data.map(entry => [
        entry.timestamp.toLocaleString('pt-BR'),
        entry.supporterId,
        ACTION_LABELS[entry.action] || entry.action,
        entry.description,
        entry.performedBy.name,
        entry.performedBy.role,
        this.formatChangesForCSV(entry.changes)
      ]);

      const csvContent = [
        csvHeaders.join(','),
        ...csvRows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');

      return csvContent;
    } catch (error) {
      throw new Error('Erro ao exportar histórico');
    }
  }

  // Formatar alterações para exibição em CSV
  formatChangesForCSV(changes) {
    if (!changes || Object.keys(changes).length === 0) {
      return 'Nenhuma alteração';
    }

    return Object.entries(changes)
      .map(([field, change]) => {
        if (typeof change.old === 'object' && change.old !== null) {
          return `${field}: ${change.old.name || change.old} → ${change.new.name || change.new}`;
        }
        return `${field}: ${change.old || 'vazio'} → ${change.new || 'vazio'}`;
      })
      .join('; ');
  }

  // Formatar alterações para exibição na interface
  formatChangesForDisplay(changes) {
    if (!changes || Object.keys(changes).length === 0) {
      return 'Nenhuma alteração registrada';
    }

    return Object.entries(changes).map(([field, change]) => ({
      field,
      oldValue: change.old,
      newValue: change.new,
      displayField: this.getFieldDisplayName(field)
    }));
  }

  // Obter nome de exibição para campos
  getFieldDisplayName(field) {
    const fieldNames = {
      name: 'Nome',
      email: 'E-mail',
      phone: 'Telefone',
      role: 'Função',
      status: 'Status',
      subordinateOf: 'Subordinado a',
      address: 'Endereço',
      neighborhood: 'Bairro',
      city: 'Cidade',
      birthDate: 'Data de Nascimento',
      lgpdAccepted: 'LGPD Aceito',
      inactivationReason: 'Motivo da Inativação'
    };

    return fieldNames[field] || field;
  }

  // Obter estatísticas do histórico
  async getHistoryStats(options = {}) {
    try {
      const historyData = await this.getGeneralHistory({ ...options, limit: 1000 });
      
      const stats = {
        totalActions: historyData.total,
        actionsByType: {},
        actionsByUser: {},
        actionsLast30Days: 0,
        actionsLast7Days: 0
      };

      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      historyData.data.forEach(entry => {
        // Contar por tipo de ação
        stats.actionsByType[entry.action] = (stats.actionsByType[entry.action] || 0) + 1;

        // Contar por usuário
        const userName = entry.performedBy.name;
        stats.actionsByUser[userName] = (stats.actionsByUser[userName] || 0) + 1;

        // Contar ações recentes
        if (entry.timestamp >= thirtyDaysAgo) {
          stats.actionsLast30Days++;
        }
        if (entry.timestamp >= sevenDaysAgo) {
          stats.actionsLast7Days++;
        }
      });

      return stats;
    } catch (error) {
      throw new Error('Erro ao obter estatísticas do histórico');
    }
  }
}

export const historyService = new HistoryService();
export default historyService;