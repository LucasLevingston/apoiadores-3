import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  TextField,
  Grid,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  CircularProgress,
  Alert,
  Tooltip,
  Card,
  CardContent,
  Stack,
  Divider,
  Switch,
  FormControlLabel
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  MoreVert as MoreVertIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  Refresh as RefreshIcon,
  Person as PersonIcon,
  AdminPanelSettings as AdminIcon,
  Star as StarIcon,
  TrendingUp as TrendingUpIcon,
  Group as GroupIcon,
  CheckCircle as ActiveIcon,
  Cancel as InactiveIcon,
  VpnKey as ResetPasswordIcon
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import toast from 'react-hot-toast';
import { userService, canManageUsers, canActivateDeactivateUser, canEditUser } from '../../services/userService';
import { useAuthStore } from '../../stores/authStore';
import UserEditDialog from '../../components/UserEditDialog';

const statusColors = {
  true: 'success',
  false: 'error',
};

const statusLabels = {
  true: 'Ativo',
  false: 'Inativo',
};



function Users() {
  const { user } = useAuthStore();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, type: '', user: null });
  const [statistics, setStatistics] = useState(null);
  const [editDialog, setEditDialog] = useState({ open: false, user: null });

  // Verificar permissões
  const hasManagePermission = canManageUsers(user?.role);

  // Carregar usuários
  const loadUsers = async () => {
    if (!hasManagePermission) {
      setError('Você não tem permissão para acessar esta página');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const filters = {
        search: searchTerm,
        role: roleFilter,
        active: statusFilter !== '' ? statusFilter === 'true' : undefined
      };

      const response = await userService.getUsers(filters, user?.role);
      setUsers(response.data);
    } catch (err) {
      setError('Erro ao carregar usuários');
      console.error('Erro ao carregar usuários:', err);
    } finally {
      setLoading(false);
    }
  };

  // Carregar estatísticas
  const loadStatistics = async () => {
    try {
      const stats = await userService.getUserStatistics(user?.role);
      setStatistics(stats);
    } catch (err) {
      console.error('Erro ao carregar estatísticas:', err);
    }
  };

  // Efeito para carregar dados
  useEffect(() => {
    loadUsers();
    loadStatistics();
  }, [searchTerm, roleFilter, statusFilter]);

  // Ativar/Desativar usuário
  const handleToggleStatus = async (userId, currentStatus) => {
    const targetUser = users.find(u => u.id === userId);
    if (!canActivateDeactivateUser(user?.role, targetUser?.role)) {
      toast.error('Você não tem permissão para alterar este usuário');
      return;
    }

    try {
      await userService.toggleUserStatus(userId, !currentStatus);
      toast.success(`Usuário ${!currentStatus ? 'ativado' : 'desativado'} com sucesso`);
      loadUsers();
      loadStatistics();
    } catch (err) {
      toast.error('Erro ao alterar status do usuário');
      console.error('Erro ao alterar status:', err);
    }
  };

  // Resetar senha
  const handleResetPassword = async (userId) => {
    try {
      const result = await userService.resetUserPassword(userId);
      toast.success(`Senha resetada para: ${result.newPassword}`);
    } catch (err) {
      toast.error('Erro ao resetar senha');
      console.error('Erro ao resetar senha:', err);
    }
  };

  // Deletar usuário
  const handleDeleteUser = async (userId) => {
    try {
      await userService.deleteUser(userId);
      toast.success('Usuário deletado com sucesso');
      loadUsers();
      loadStatistics();
    } catch (err) {
      toast.error(err.message || 'Erro ao deletar usuário');
      console.error('Erro ao deletar usuário:', err);
    }
  };

  // Configuração das colunas do DataGrid
  const columns = [
    {
      field: 'name',
      headerName: '👤 Nome',
      width: 200,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {params.row.role === 'admin' ? (
            <AdminIcon color="error" fontSize="small" />
          ) : params.row.hierarchicalRole === 'Principal' ? (
            <StarIcon sx={{ color: '#FFD700' }} fontSize="small" />
          ) : (
            <PersonIcon color="primary" fontSize="small" />
          )}
          <Typography variant="body2" fontWeight="medium">
            {params.value}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'email',
      headerName: '📧 E-mail',
      width: 250,
    },
    {
      field: 'hierarchicalRole',
      headerName: 'Função',
      width: 160,
      renderCell: (params) => {
        const role = params.value || 'Apoiador';
        const getChipStyle = (role) => {
          switch (role) {
            case 'Administrador': 
              return { 
                backgroundColor: '#8B0000', // Vermelho escuro para admin
                color: 'white',
                fontWeight: 'bold'
              };
            case 'Principal': 
              return { 
                backgroundColor: '#FF8C00', // Azul laranja
                color: 'white',
                fontWeight: 'bold'
              };
            case 'Coordenador Geral': 
              return { 
                backgroundColor: '#003366', // Azul escuro
                color: 'white',
                fontWeight: 'bold'
              };
            case 'Coordenador Regional': 
              return { 
                backgroundColor: '#87CEEB', // Azul claro
                color: '#003366',
                fontWeight: 'bold'
              };
            case 'Líder': 
              return { 
                backgroundColor: '#006400', // Verde escuro
                color: 'white',
                fontWeight: 'bold'
              };
            default: 
              return { 
                backgroundColor: '#D3D3D3', // Cinza claro
                color: '#666666',
                fontWeight: 'normal'
              };
          }
        };
        
        return (
          <Chip
            label={role}
            size="small"
            sx={getChipStyle(role)}
          />
        );
      },
    },
    {
      field: 'active',
      headerName: 'Status',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={statusLabels[params.value]}
          color={statusColors[params.value]}
          size="small"
          variant={params.value ? 'filled' : 'outlined'}
          icon={params.value ? <ActiveIcon /> : <InactiveIcon />}
        />
      ),
    },
    {
      field: 'createdAt',
      headerName: 'Criado em',
      width: 140,
      renderCell: (params) => {
        const date = new Date(params.value);
        return date.toLocaleDateString('pt-BR');
      },
    },
    {
      field: 'actions',
      headerName: 'Ações',
      width: 120,
      sortable: false,
      renderCell: (params) => (
        <Box>
          <Tooltip title="Ações">
            <IconButton
              size="small"
              onClick={(e) => {
                setSelectedUser(params.row);
                setMenuAnchor(e.currentTarget);
              }}
            >
              <MoreVertIcon />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  if (!hasManagePermission) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom>
          Usuários
        </Typography>
        <Paper sx={{ p: 3 }}>
          <Alert severity="error">
            Você não tem permissão para acessar esta página. Apenas Administradores, Principal e Coordenadores Gerais podem gerenciar usuários.
          </Alert>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', maxWidth: '100%' }}>
      {/* Cabeçalho */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" fontWeight="bold">
          👥 Usuários
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => {
              loadUsers();
              loadStatistics();
            }}
            disabled={loading}
          >
            Atualizar
          </Button>
        </Box>
      </Box>

      {/* Estatísticas */}
      {statistics && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="primary" fontWeight="bold">
                  {statistics.total}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total de Usuários
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="success.main" fontWeight="bold">
                  {statistics.active}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Usuários Ativos
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="error.main" fontWeight="bold">
                  {statistics.inactive}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Usuários Inativos
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="warning.main" fontWeight="bold">
                  {Object.keys(statistics.byRole).length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Tipos de Função
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Filtros */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              placeholder="Buscar por nome, e-mail ou função..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon color="action" sx={{ mr: 1 }} />,
              }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>Função</InputLabel>
              <Select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                label="Função"
              >
                <MenuItem value="">Todas</MenuItem>
                <MenuItem value="admin">Administrador</MenuItem>
                <MenuItem value="principal">Principal</MenuItem>
                <MenuItem value="coordenador_geral">Coordenador Geral</MenuItem>
                <MenuItem value="coordenador_regional">Coordenador Regional</MenuItem>
                <MenuItem value="lider">Líder</MenuItem>
                <MenuItem value="apoiador">Apoiador</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                label="Status"
              >
                <MenuItem value="">Todos</MenuItem>
                <MenuItem value="true">Ativo</MenuItem>
                <MenuItem value="false">Inativo</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {/* Tabela de usuários */}
      <Paper sx={{ height: 'calc(100vh - 400px)', minHeight: 400, width: '100%' }}>
        <DataGrid
          rows={users}
          columns={columns}
          loading={loading}
          disableRowSelectionOnClick
          pageSizeOptions={[10, 25, 50]}
          initialState={{
            pagination: {
              paginationModel: { page: 0, pageSize: 10 },
            },
          }}
          sx={{
            border: 0,
            '& .MuiDataGrid-cell:focus': {
              outline: 'none',
            },
            '& .MuiDataGrid-row:hover': {
              backgroundColor: 'action.hover',
            },
          }}
        />
      </Paper>

      {/* Menu de ações */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
      >
        <MenuItem
          onClick={() => {
            if (selectedUser && canEditUser(user?.role, selectedUser?.role, user?.id, selectedUser?.id)) {
              setEditDialog({ open: true, user: selectedUser });
            } else {
              toast.error('Você não tem permissão para editar este usuário');
            }
            setMenuAnchor(null);
          }}
        >
          <EditIcon sx={{ mr: 1 }} />
          Editar
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (selectedUser && canActivateDeactivateUser(user?.role, selectedUser?.role)) {
              handleToggleStatus(selectedUser.id, selectedUser.active);
            } else {
              toast.error('Você não tem permissão para alterar este usuário');
            }
            setMenuAnchor(null);
          }}
        >
          {selectedUser?.active ? <InactiveIcon sx={{ mr: 1 }} /> : <ActiveIcon sx={{ mr: 1 }} />}
          {selectedUser?.active ? 'Desativar' : 'Ativar'}
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (selectedUser) {
              setConfirmDialog({ open: true, type: 'resetPassword', user: selectedUser });
            }
            setMenuAnchor(null);
          }}
        >
          <ResetPasswordIcon sx={{ mr: 1 }} />
          Resetar Senha
        </MenuItem>
        {user?.role === 'admin' && (
          <MenuItem
            onClick={() => {
              if (selectedUser) {
                setConfirmDialog({ open: true, type: 'delete', user: selectedUser });
              }
              setMenuAnchor(null);
            }}
            sx={{ color: 'error.main' }}
          >
            <DeleteIcon sx={{ mr: 1 }} />
            Deletar
          </MenuItem>
        )}
      </Menu>

      {/* Dialog de confirmação */}
      <Dialog
        open={confirmDialog.open}
        onClose={() => setConfirmDialog({ open: false, type: '', user: null })}
      >
        <DialogTitle>
          {confirmDialog.type === 'delete' ? 'Confirmar Exclusão' : 'Confirmar Reset de Senha'}
        </DialogTitle>
        <DialogContent>
          <Typography>
            {confirmDialog.type === 'delete' 
              ? `Tem certeza que deseja deletar o usuário "${confirmDialog.user?.name}"? Esta ação não pode ser desfeita.`
              : `Tem certeza que deseja resetar a senha do usuário "${confirmDialog.user?.name}"? A nova senha será "123456".`
            }
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDialog({ open: false, type: '', user: null })}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              if (confirmDialog.type === 'delete') {
                handleDeleteUser(confirmDialog.user.id);
              } else {
                handleResetPassword(confirmDialog.user.id);
              }
              setConfirmDialog({ open: false, type: '', user: null });
            }}
            color={confirmDialog.type === 'delete' ? 'error' : 'primary'}
            variant="contained"
          >
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog de edição */}
      <UserEditDialog
        open={editDialog.open}
        user={editDialog.user}
        currentUser={user}
        onClose={() => setEditDialog({ open: false, user: null })}
        onUserUpdated={() => {
          loadUsers();
          loadStatistics();
        }}
      />

      {/* Erro */}
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
    </Box>
  );
}

export default Users;