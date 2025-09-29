class LGPDService {
  constructor() {
    this.storageKey = 'lgpd_acceptances';
    this.tokensKey = 'lgpd_tokens';
  }

  // Gerar token seguro para aceite
  generateSecureToken(supporterId) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    const token = `lgpd_${supporterId}_${timestamp}_${random}`;
    
    // Armazenar token com dados de segurança
    const tokenData = {
      token,
      supporterId,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 dias
      used: false
    };
    
    this.saveToken(tokenData);
    return token;
  }

  // Salvar token
  saveToken(tokenData) {
    try {
      const tokens = this.getTokens();
      tokens[tokenData.token] = tokenData;
      localStorage.setItem(this.tokensKey, JSON.stringify(tokens));
    } catch (error) {
      console.error('Erro ao salvar token:', error);
      throw new Error('Erro ao gerar token de aceite');
    }
  }

  // Obter todos os tokens
  getTokens() {
    try {
      return JSON.parse(localStorage.getItem(this.tokensKey) || '{}');
    } catch (error) {
      console.error('Erro ao carregar tokens:', error);
      return {};
    }
  }

  // Validar token
  validateToken(token) {
    try {
      const tokens = this.getTokens();
      const tokenData = tokens[token];
      
      if (!tokenData) {
        return { valid: false, error: 'Token não encontrado' };
      }
      
      if (tokenData.used) {
        return { valid: false, error: 'Token já utilizado' };
      }
      
      if (new Date() > new Date(tokenData.expiresAt)) {
        return { valid: false, error: 'Token expirado' };
      }
      
      return { valid: true, data: tokenData };
    } catch (error) {
      console.error('Erro ao validar token:', error);
      return { valid: false, error: 'Erro interno' };
    }
  }

  // Obter informações do dispositivo
  getDeviceInfo() {
    const userAgent = navigator.userAgent;
    const platform = navigator.platform;
    const language = navigator.language;
    const screenResolution = `${window.screen.width}x${window.screen.height}`;
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    
    // Detectar tipo de dispositivo
    let deviceType = 'Desktop';
    if (/Mobile|Android|iPhone|iPad/.test(userAgent)) {
      deviceType = 'Mobile';
    } else if (/Tablet|iPad/.test(userAgent)) {
      deviceType = 'Tablet';
    }
    
    // Detectar navegador
    let browser = 'Unknown';
    if (userAgent.includes('Chrome')) browser = 'Chrome';
    else if (userAgent.includes('Firefox')) browser = 'Firefox';
    else if (userAgent.includes('Safari')) browser = 'Safari';
    else if (userAgent.includes('Edge')) browser = 'Edge';
    
    return {
      userAgent,
      platform,
      language,
      screenResolution,
      timezone,
      deviceType,
      browser,
      timestamp: new Date().toISOString()
    };
  }

  // Obter IP (simulado - em produção seria obtido do servidor)
  async getClientIP() {
    try {
      // Em produção, isso seria feito no backend
      // Por enquanto, vamos simular com dados locais
      return {
        ip: '192.168.1.100', // IP simulado
        location: 'São Paulo, SP, Brasil',
        isp: 'Provedor Local',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Erro ao obter IP:', error);
      return {
        ip: 'Não disponível',
        location: 'Não disponível',
        isp: 'Não disponível',
        timestamp: new Date().toISOString()
      };
    }
  }

  // Registrar aceite LGPD
  async registerAcceptance(token, acceptanceData) {
    try {
      // Validar token
      const tokenValidation = this.validateToken(token);
      if (!tokenValidation.valid) {
        throw new Error(tokenValidation.error);
      }

      // Obter dados técnicos
      const deviceInfo = this.getDeviceInfo();
      const ipInfo = await this.getClientIP();
      
      // Criar registro de aceite
      const acceptance = {
        id: Date.now(),
        token,
        supporterId: tokenValidation.data.supporterId,
        acceptedAt: new Date().toISOString(),
        ipAddress: ipInfo.ip,
        ipLocation: ipInfo.location,
        isp: ipInfo.isp,
        deviceInfo,
        acceptanceData: {
          termsVersion: '1.0',
          acceptedTerms: acceptanceData.acceptedTerms || false,
          additionalConsents: acceptanceData.additionalConsents || {},
          signature: acceptanceData.signature || null
        },
        legalProof: {
          hash: this.generateProofHash(tokenValidation.data.supporterId, ipInfo, deviceInfo),
          timestamp: new Date().toISOString(),
          version: '1.0'
        }
      };

      // Salvar aceite
      this.saveAcceptance(acceptance);
      
      // Marcar token como usado
      this.markTokenAsUsed(token);
      
      return {
        success: true,
        acceptanceId: acceptance.id,
        proofHash: acceptance.legalProof.hash
      };
      
    } catch (error) {
      console.error('Erro ao registrar aceite:', error);
      throw new Error('Erro ao registrar aceite LGPD');
    }
  }

  // Gerar hash de prova legal
  generateProofHash(supporterId, ipInfo, deviceInfo) {
    const data = `${supporterId}_${ipInfo.ip}_${deviceInfo.userAgent}_${Date.now()}`;
    // Em produção, usar uma biblioteca de hash criptográfico
    return btoa(data).replace(/[^a-zA-Z0-9]/g, '').substring(0, 32);
  }

  // Salvar aceite
  saveAcceptance(acceptance) {
    try {
      const acceptances = this.getAcceptances();
      acceptances[acceptance.id] = acceptance;
      localStorage.setItem(this.storageKey, JSON.stringify(acceptances));
    } catch (error) {
      console.error('Erro ao salvar aceite:', error);
      throw new Error('Erro ao salvar aceite');
    }
  }

  // Obter todos os aceites
  getAcceptances() {
    try {
      return JSON.parse(localStorage.getItem(this.storageKey) || '{}');
    } catch (error) {
      console.error('Erro ao carregar aceites:', error);
      return {};
    }
  }

  // Marcar token como usado
  markTokenAsUsed(token) {
    try {
      const tokens = this.getTokens();
      if (tokens[token]) {
        tokens[token].used = true;
        tokens[token].usedAt = new Date().toISOString();
        localStorage.setItem(this.tokensKey, JSON.stringify(tokens));
      }
    } catch (error) {
      console.error('Erro ao marcar token como usado:', error);
    }
  }

  // Verificar se apoiador tem aceite válido
  hasValidAcceptance(supporterId) {
    try {
      const acceptances = this.getAcceptances();
      const supporterAcceptances = Object.values(acceptances)
        .filter(acc => acc.supporterId === supporterId)
        .sort((a, b) => new Date(b.acceptedAt) - new Date(a.acceptedAt));
      
      return supporterAcceptances.length > 0 ? supporterAcceptances[0] : null;
    } catch (error) {
      console.error('Erro ao verificar aceite:', error);
      return null;
    }
  }

  // Obter aceite por ID
  getAcceptanceById(acceptanceId) {
    try {
      const acceptances = this.getAcceptances();
      return acceptances[acceptanceId] || null;
    } catch (error) {
      console.error('Erro ao obter aceite:', error);
      return null;
    }
  }

  // Gerar relatório de aceites
  generateAcceptanceReport() {
    try {
      const acceptances = Object.values(this.getAcceptances());
      
      return {
        total: acceptances.length,
        byMonth: this.groupAcceptancesByMonth(acceptances),
        byDevice: this.groupAcceptancesByDevice(acceptances),
        recent: acceptances
          .sort((a, b) => new Date(b.acceptedAt) - new Date(a.acceptedAt))
          .slice(0, 10)
      };
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      return { total: 0, byMonth: {}, byDevice: {}, recent: [] };
    }
  }

  // Agrupar aceites por mês
  groupAcceptancesByMonth(acceptances) {
    return acceptances.reduce((acc, acceptance) => {
      const month = new Date(acceptance.acceptedAt).toISOString().substring(0, 7);
      acc[month] = (acc[month] || 0) + 1;
      return acc;
    }, {});
  }

  // Agrupar aceites por dispositivo
  groupAcceptancesByDevice(acceptances) {
    return acceptances.reduce((acc, acceptance) => {
      const deviceType = acceptance.deviceInfo.deviceType;
      acc[deviceType] = (acc[deviceType] || 0) + 1;
      return acc;
    }, {});
  }

  // Exportar dados para auditoria
  exportForAudit(supporterId = null) {
    try {
      const acceptances = Object.values(this.getAcceptances());
      const filteredAcceptances = supporterId 
        ? acceptances.filter(acc => acc.supporterId === supporterId)
        : acceptances;
      
      return {
        exportDate: new Date().toISOString(),
        totalRecords: filteredAcceptances.length,
        data: filteredAcceptances.map(acc => ({
          id: acc.id,
          supporterId: acc.supporterId,
          acceptedAt: acc.acceptedAt,
          ipAddress: acc.ipAddress,
          deviceType: acc.deviceInfo.deviceType,
          browser: acc.deviceInfo.browser,
          proofHash: acc.legalProof.hash,
          termsVersion: acc.acceptanceData.termsVersion
        }))
      };
    } catch (error) {
      console.error('Erro ao exportar dados:', error);
      throw new Error('Erro ao exportar dados de auditoria');
    }
  }

  // Limpar tokens expirados
  cleanExpiredTokens() {
    try {
      const tokens = this.getTokens();
      const now = new Date();
      const validTokens = {};
      
      Object.entries(tokens).forEach(([token, data]) => {
        if (new Date(data.expiresAt) > now) {
          validTokens[token] = data;
        }
      });
      
      localStorage.setItem(this.tokensKey, JSON.stringify(validTokens));
      return Object.keys(tokens).length - Object.keys(validTokens).length;
    } catch (error) {
      console.error('Erro ao limpar tokens:', error);
      return 0;
    }
  }
}

const lgpdService = new LGPDService();
export default lgpdService;