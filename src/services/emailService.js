// Serviço de Email para recuperação de senha e notificações
class EmailService {
  constructor() {
    this.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:3001';
  }

  /**
   * Envia email de recuperação de senha
   * @param {string} email - Email do usuário
   * @returns {Promise<Object>} Resposta da API
   */
  async sendPasswordResetEmail(email) {
    try {
      // Simular chamada para API de envio de email
      // Em produção, isso seria uma chamada real para o backend
      const response = await fetch(`${this.baseURL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        throw new Error('Erro ao enviar email de recuperação');
      }

      return await response.json();
    } catch (error) {
      // Para demonstração, vamos simular o envio
      console.log(`Simulando envio de email de recuperação para: ${email}`);
      
      // Simular delay de rede
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Simular sucesso (em produção, verificar se email existe no sistema)
      const emailExists = this.checkIfEmailExists(email);
      
      if (!emailExists) {
        throw new Error('Email não encontrado no sistema');
      }

      return {
        success: true,
        message: 'Email de recuperação enviado com sucesso',
        email: email
      };
    }
  }

  /**
   * Verifica se o email existe no sistema (simulação)
   * @param {string} email - Email a ser verificado
   * @returns {boolean} True se o email existe
   */
  checkIfEmailExists(email) {
    // Lista de emails de teste que "existem" no sistema
    const validEmails = [
      'admin@sistema.com',
      'principal@sistema.com',
      'coord.geral@sistema.com',
      'coord.regional@sistema.com',
      'lider@sistema.com',
      'apoiador@sistema.com'
    ];

    return validEmails.includes(email.toLowerCase());
  }

  /**
   * Envia email de notificação para aprovação de cadastro
   * @param {Object} userData - Dados do usuário
   * @param {string} approverEmail - Email do aprovador
   * @returns {Promise<Object>} Resposta da API
   */
  async sendApprovalNotificationEmail(userData, approverEmail) {
    try {
      console.log(`Enviando notificação de aprovação para: ${approverEmail}`);
      console.log(`Dados do usuário:`, userData);

      // Simular delay de rede
      await new Promise(resolve => setTimeout(resolve, 1000));

      return {
        success: true,
        message: 'Email de notificação enviado com sucesso',
        approverEmail: approverEmail,
        userData: userData
      };
    } catch (error) {
      throw new Error('Erro ao enviar email de notificação');
    }
  }

  /**
   * Envia email de boas-vindas após aprovação
   * @param {Object} userData - Dados do usuário aprovado
   * @returns {Promise<Object>} Resposta da API
   */
  async sendWelcomeEmail(userData) {
    try {
      console.log(`Enviando email de boas-vindas para: ${userData.email}`);

      // Simular delay de rede
      await new Promise(resolve => setTimeout(resolve, 1000));

      return {
        success: true,
        message: 'Email de boas-vindas enviado com sucesso',
        userEmail: userData.email
      };
    } catch (error) {
      throw new Error('Erro ao enviar email de boas-vindas');
    }
  }

  /**
   * Envia email com senha temporária
   * @param {string} email - Email do usuário
   * @param {string} tempPassword - Senha temporária
   * @returns {Promise<Object>} Resposta da API
   */
  async sendTemporaryPasswordEmail(email, tempPassword) {
    try {
      console.log(`Enviando senha temporária para: ${email}`);
      console.log(`Senha temporária: ${tempPassword}`);

      // Simular delay de rede
      await new Promise(resolve => setTimeout(resolve, 1000));

      return {
        success: true,
        message: 'Email com senha temporária enviado com sucesso',
        email: email
      };
    } catch (error) {
      throw new Error('Erro ao enviar email com senha temporária');
    }
  }
}

// Instância singleton do serviço
const emailService = new EmailService();

export default emailService;