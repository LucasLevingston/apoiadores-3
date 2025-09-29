import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import authService from '../services/authService';

const useAuthStore = create(
  persist(
    (set, get) => ({
      // Estado inicial
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      needsPasswordChange: false,

      // Ações de autenticação
      login: async (email, password) => {
        set({ isLoading: true, error: null });
        
        try {
          const response = await authService.login(email, password);
          
          set({
            user: response.user,
            token: response.token,
            isAuthenticated: true,
            isLoading: false,
            error: null,
            needsPasswordChange: response.user.tempPassword || false
          });

          // Salvar token no localStorage para persistência
          localStorage.setItem('auth_token', response.token);
          
          return response;
        } catch (error) {
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: error.message
          });
          
          throw error;
        }
      },

      // Logout
      logout: async () => {
        set({ isLoading: true });
        
        try {
          await authService.logout();
          
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: null
          });
          
          // Limpar localStorage
          localStorage.removeItem('auth_token');
          localStorage.removeItem('user_data');
          
        } catch (error) {
          console.error('Erro no logout:', error);
          
          // Mesmo com erro, limpar o estado local
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: null
          });
        }
      },

      // Validar sessão existente
      validateSession: async () => {
        const { token } = get();
        
        console.log('🔄 [STORE] Iniciando validateSession...');
        
        if (!token) {
          console.log('❌ [STORE] Nenhum token encontrado no store');
          return false;
        }

        console.log('🔑 [STORE] Token encontrado no store:', token.substring(0, 20) + '...');
        set({ isLoading: true });
        
        try {
          console.log('📞 [STORE] Chamando authService.validateSession...');
          const user = await authService.validateSession(token);
          
          console.log('✅ [STORE] Validação bem-sucedida, dados do usuário:', user.name);
          
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
            needsPasswordChange: user.tempPassword || false
          });
          
          return true;
        } catch (error) {
          console.error('💥 [STORE] Erro na validação da sessão:', error.message);
          
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: null
          });
          
          localStorage.removeItem('auth_token');
          localStorage.removeItem('user_data');
          
          console.log('🧹 [STORE] Token removido do localStorage devido ao erro');
          
          return false;
        }
      },

      // Alterar senha
      changePassword: async (currentPassword, newPassword) => {
        const { user } = get();
        
        if (!user) {
          throw new Error('Usuário não autenticado');
        }

        set({ isLoading: true, error: null });
        
        try {
          const response = await authService.changePassword(
            user.id, 
            currentPassword, 
            newPassword
          );
          
          // Atualizar o usuário para remover o flag de senha temporária
          const updatedUser = { ...user, tempPassword: false };
          
          set({ 
            isLoading: false,
            user: updatedUser,
            needsPasswordChange: false
          });
          
          return response;
        } catch (error) {
          set({ 
            isLoading: false, 
            error: error.message 
          });
          
          throw error;
        }
      },

      // Atualizar informações do usuário
      updateUser: async () => {
        const { user } = get();
        
        if (!user) {
          return;
        }

        try {
          const updatedUser = await authService.getUserInfo(user.id);
          
          set({ user: updatedUser });
          
          return updatedUser;
        } catch (error) {
          console.error('Erro ao atualizar usuário:', error);
        }
      },

      // Verificar permissão
      hasPermission: (permission) => {
        const { user } = get();
        
        if (!user || !user.permissions) {
          return false;
        }
        
        return authService.hasPermission(user.permissions, permission);
      },

      // Verificar se pode acessar role
      canAccessRole: (requiredRole) => {
        const { user } = get();
        
        if (!user) {
          return false;
        }
        
        return authService.canAccessRole(user.role, requiredRole);
      },

      // Obter usuários subordinados
      getSubordinateUsers: async () => {
        const { user } = get();
        
        if (!user) {
          return [];
        }

        try {
          return await authService.getSubordinateUsers(user.id);
        } catch (error) {
          console.error('Erro ao buscar subordinados:', error);
          return [];
        }
      },

      // Limpar erro
      clearError: () => {
        set({ error: null });
      },

      // Limpar flag de mudança de senha
      clearPasswordChangeFlag: () => {
        set({ needsPasswordChange: false });
      },

      // Verificar se é admin
      isAdmin: () => {
        const { user } = get();
        return user?.role === 'admin';
      },

      // Verificar se é principal
      isPrincipal: () => {
        const { user } = get();
        return user?.role === 'principal' || user?.role === 'admin';
      },

      // Verificar se é coordenador (geral ou regional)
      isCoordinator: () => {
        const { user } = get();
        return ['admin', 'principal', 'coordenador_geral', 'coordenador_regional'].includes(user?.role);
      },

      // Verificar se é líder
      isLeader: () => {
        const { user } = get();
        return ['admin', 'principal', 'coordenador_geral', 'coordenador_regional', 'lider'].includes(user?.role);
      },

      // Obter nível hierárquico
      getHierarchyLevel: () => {
        const { user } = get();
        
        const levels = {
          'admin': 5,
          'principal': 4,
          'coordenador_geral': 3,
          'coordenador_regional': 2,
          'lider': 1,
          'apoiador': 0
        };
        
        return levels[user?.role] || 0;
      },

      // Verificar se pode gerenciar usuário
      canManageUser: (targetUserRole) => {
        const { user } = get();
        
        if (!user) {
          return false;
        }
        
        const userLevel = get().getHierarchyLevel();
        const targetLevel = {
          'admin': 5,
          'principal': 4,
          'coordenador_geral': 3,
          'coordenador_regional': 2,
          'lider': 1,
          'apoiador': 0
        }[targetUserRole] || 0;
        
        return userLevel > targetLevel;
      },

      // Inicializar store (verificar token existente)
      initialize: async () => {
        const token = localStorage.getItem('auth_token');
        
        if (token) {
          set({ token });
          await get().validateSession();
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
);

export { useAuthStore };
export default useAuthStore;