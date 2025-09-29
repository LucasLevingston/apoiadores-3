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
  DialogContentText,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  Autocomplete,
  CircularProgress,
  Alert,
  Fab,
  Tooltip,
  Card,
  CardContent,
  Stack,
  Divider
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  MoreVert as MoreVertIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Block as BlockIcon,
  Visibility as ViewIcon,
  Download as DownloadIcon,
  Refresh as RefreshIcon,
  Person as PersonIcon,
  WhatsApp as WhatsAppIcon,
  Badge,
  History,
  Phone,
  Email,
  LocationOn,
  Cake,
  Groups,
  TrendingUp,
  Dashboard,
  LocationCity,
  Home,
  Work,
  CheckCircle,
  Cancel,
  HourglassEmpty,
  PlayArrow as ActivateIcon,
  Person,
  Star,
  DeleteSweep,
  SwapHoriz,
  Upload as UploadIcon
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import SupporterForm from '../../components/SupporterForm';
import SupporterActionConfirmDialog from '../../components/SupporterActionConfirmDialog';
import SupporterHistoryDialog from '../../components/SupporterHistoryDialog';
import ChangeSubordinationDialog from '../../components/ChangeSubordinationDialog';
import CSVUpload from '../../components/CSVUpload';
import { 
  supporterService, 
  canEditSupporter, 
  canDeleteSupporter, 
  filterSupportersByPermissions,
  checkCanCreateSupporter 
} from '../../services/supporterService';
import { formatCPF } from '../../utils/validators';
import { useAuthStore } from '../../stores/authStore';

const statusColors = {
  active: 'success',
  pending: 'warning',
  inactive: 'error',
};

const statusLabels = {
  active: 'Ativo',
  pending: 'Pendente',
  inactive: 'Inativo',
};

// Função para ordenação customizada da hierarquia
const getHierarchyOrder = (role) => {
  const hierarchyOrder = {
    'Principal': 1,
    'Coordenador Geral': 2,
    'Coordenador Regional': 3,
    'Líder': 4,
    'Apoiador': 5
  };
  return hierarchyOrder[role] || 6; // Valores não mapeados vão para o final
};

const hierarchyComparator = (v1, v2) => {
  const role1 = v1 || 'Apoiador';
  const role2 = v2 || 'Apoiador';
  const order1 = getHierarchyOrder(role1);
  const order2 = getHierarchyOrder(role2);
  return order1 - order2;
};



function Supporters() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  // Estados principais
  const [supporters, setSupporters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  // Estados de filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [neighborhoodFilter, setNeighborhoodFilter] = useState('');
  const [leaderFilter, setLeaderFilter] = useState('');
  const [leadershipFilter, setLeadershipFilter] = useState('');

  // Estados de UI
  const [selectedSupporter, setSelectedSupporter] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [supporterToDelete, setSupporterToDelete] = useState(null);
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingSupporter, setEditingSupporter] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewingSupporter, setViewingSupporter] = useState(null);
  const [deleteAllDialogOpen, setDeleteAllDialogOpen] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [historySupporter, setHistorySupporter] = useState(null);
  const [cepFixDialogOpen, setCepFixDialogOpen] = useState(false);
  const [cepFixLoading, setCepFixLoading] = useState(false);
  const [cepFixResults, setCepFixResults] = useState(null);
  
  // Estados para o novo componente de confirmação
  const [actionConfirmDialogOpen, setActionConfirmDialogOpen] = useState(false);
  const [actionType, setActionType] = useState(''); // 'delete' ou 'inactivate'
  const [supporterForAction, setSupporterForAction] = useState(null);
  
  // Estados para alteração de subordinação
  const [changeSubordinationDialogOpen, setChangeSubordinationDialogOpen] = useState(false);
  const [subordinationSupporter, setSubordinationSupporter] = useState(null);
  
  // Estados para importação CSV
  const [csvDialogOpen, setCsvDialogOpen] = useState(false);

  // Carregar apoiadores
  const loadSupporters = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const filters = {
        search: searchTerm,
        status: statusFilter,
        city: cityFilter,
        neighborhood: neighborhoodFilter,
        leader: leaderFilter,
        page: page + 1,
        limit: pageSize
      };

      const response = await supporterService.getSupporters(filters);
      
      // Aplicar filtro de permissões hierárquicas
      let filteredSupporters = filterSupportersByPermissions(
        response.data, 
        user?.hierarchicalRole || user?.role, 
        user?.id
      );
      
      // Aplicar filtro de liderança se selecionado
      if (leadershipFilter) {
        // Função para buscar subordinados usando os dados carregados
        const getSubordinatesFromData = (leaderId, data) => {
          const result = [];
          const directSubordinates = data.filter(s => s.subordinateOf === leaderId);
          
          directSubordinates.forEach(subordinate => {
            result.push(subordinate);
            // Buscar subordinados dos subordinados recursivamente
            const indirectSubordinates = getSubordinatesFromData(subordinate.id, data);
            result.push(...indirectSubordinates);
          });
          
          return result;
        };
        
        const subordinates = getSubordinatesFromData(leadershipFilter, filteredSupporters);
        const subordinateIds = subordinates.map(s => s.id);
        // Incluir o próprio líder selecionado na lista
        subordinateIds.push(leadershipFilter);
        filteredSupporters = filteredSupporters.filter(s => subordinateIds.includes(s.id));
      }
      
      setSupporters(filteredSupporters);
      setTotalCount(filteredSupporters.length);
    } catch (err) {
      setError('Erro ao carregar apoiadores');
      console.error('Erro ao carregar apoiadores:', err);
    } finally {
      setLoading(false);
    }
  };

  // Efeito para carregar dados
  useEffect(() => {
    loadSupporters();
  }, [page, pageSize, searchTerm, statusFilter, cityFilter, neighborhoodFilter, leaderFilter, leadershipFilter]);

  // Filtro automático de liderança removido - agora a lógica está no filterSupportersByPermissions
  // Líderes e apoiadores veem automaticamente toda sua rede através do filtro de permissões

  // Função para buscar todos os subordinados diretos e indiretos
  const getAllSubordinates = (leaderId) => {
    if (!leaderId) return [];
    
    const result = [];
    const directSubordinates = supporters.filter(s => s.subordinateOf === leaderId);
    
    directSubordinates.forEach(subordinate => {
      result.push(subordinate);
      // Buscar subordinados dos subordinados recursivamente
      const indirectSubordinates = getAllSubordinates(subordinate.id);
      result.push(...indirectSubordinates);
    });
    
    return result;
  };

  // Configuração das colunas do DataGrid
  const columns = [
    {
      field: 'name',
      headerName: 'Nome',
      width: 280,
      renderCell: (params) => {
        const isPrincipal = params.row.subordinateOf === null;
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {isPrincipal ? (
              <Tooltip title="Principal - Primeiro apoiador cadastrado">
                <Star sx={{ color: '#FFD700', fontSize: 20 }} />
              </Tooltip>
            ) : (
              <PersonIcon color="primary" fontSize="small" />
            )}
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Typography variant="body2" fontWeight="medium">
                  {params.value}
                </Typography>
                {isPrincipal && (
                  <Chip 
                    label="Principal" 
                    size="small" 
                    color="warning"
                    variant="outlined"
                    sx={{ fontSize: '0.7rem', height: 20 }}
                  />
                )}
              </Box>
              <Typography variant="caption" color="text.secondary">
                {params.row.profession}
              </Typography>
            </Box>
          </Box>
        );
      },
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      renderCell: (params) => {
        const statusIcons = {
          active: <CheckCircle />,
          pending: <HourglassEmpty />,
          inactive: <Cancel />
        };
        return (
          <Chip
            icon={statusIcons[params.value]}
            label={statusLabels[params.value]}
            color={statusColors[params.value]}
            size="small"
          />
        );
      },
    },
    {
      field: 'cpf',
      headerName: 'CPF',
      width: 130,
      renderCell: (params) => formatCPF(params.value),
    },
    {
      field: 'hierarchicalRole',
      headerName: 'Função',
      width: 180,
      sortComparator: hierarchyComparator,
      renderCell: (params) => {
        const role = params.value || 'Apoiador';
        const getChipStyle = (role) => {
          switch (role) {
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
      field: 'subordinateOf',
      headerName: 'Subordinado a',
      width: 200,
      renderCell: (params) => {
        if (!params.value) return '-';
        const leader = supporters.find(s => s.id === params.value);
        return leader ? leader.name : '-';
      },
    },
    {
      field: 'subordinateCount',
      headerName: 'Subordinados Ativos',
      width: 130,
      align: 'center',
      renderCell: (params) => {
        // Função para contar subordinados recursivamente (apenas ativos)
        const countAllSubordinates = (supporterId) => {
          const directSubordinates = supporters.filter(s => 
            s.subordinateOf === supporterId && s.status === 'active'
          );
          let totalCount = directSubordinates.length;
          
          // Contar subordinados dos subordinados recursivamente
          directSubordinates.forEach(subordinate => {
            totalCount += countAllSubordinates(subordinate.id);
          });
          
          return totalCount;
        };
        
        const count = countAllSubordinates(params.row.id);
        return count > 0 ? (
          <Chip
            label={count}
            color="success"
            size="small"
            variant="outlined"
          />
        ) : null;
      },
    },
    {
      field: 'inactiveSubordinateCount',
      headerName: 'Subordinados Inativos',
      width: 140,
      align: 'center',
      renderCell: (params) => {
        // Função para contar subordinados inativos recursivamente
        const countInactiveSubordinates = (supporterId, visited = new Set()) => {
          // Verificar se já visitamos este ID para evitar recursão infinita
          if (visited.has(supporterId)) {
            return 0;
          }
          
          // Adicionar o ID atual ao conjunto de visitados
          visited.add(supporterId);
          
          const directSubordinates = supporters.filter(s => 
            s.subordinateOf === supporterId
          );
          let totalCount = 0;
          
          // Contar subordinados inativos diretos
          directSubordinates.forEach(subordinate => {
            if (subordinate.status === 'inactive' || subordinate.status === 'pending') {
              totalCount++;
            }
            // Contar subordinados inativos dos subordinados recursivamente (independente do status do subordinado)
            totalCount += countInactiveSubordinates(subordinate.id, visited);
          });
          
          return totalCount;
        };
        
        const count = countInactiveSubordinates(params.row.id);
        return count > 0 ? (
          <Chip
            label={count}
            color="warning"
            size="small"
            variant="outlined"
          />
        ) : null;
      },
    },
    {
      field: 'whatsapp',
      headerName: '💬 WhatsApp',
      width: 120,
      align: 'center',
      sortable: false,
      renderCell: (params) => (
        <Tooltip title="Abrir WhatsApp">
          <IconButton
            onClick={() => {
              const phone = params.row.phone.replace(/\D/g, '');
              const whatsappUrl = `https://wa.me/55${phone}`;
              window.open(whatsappUrl, '_blank');
            }}
            size="small"
            color="success"
          >
            <WhatsAppIcon />
          </IconButton>
        </Tooltip>
      ),
    },
    {
      field: 'age',
      headerName: 'Idade',
      width: 80,
      align: 'center',
    },
    {
      field: 'neighborhood',
      headerName: 'Bairro',
      width: 180,
    },
    {
      field: 'city',
      headerName: 'Cidade',
      width: 150,
    },
    {
      field: 'actions',
      headerName: '⚙️ Ações',
      width: 100,
      sortable: false,
      renderCell: (params) => (
        <IconButton
          onClick={(event) => handleMenuClick(event, params.row)}
          size="small"
        >
          <MoreVertIcon />
        </IconButton>
      ),
    },
  ];

  // Handlers de menu
  const handleMenuClick = (event, supporter) => {
    setAnchorEl(event.currentTarget);
    setSelectedSupporter(supporter);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedSupporter(null);
  };

  const handleView = () => {
    if (selectedSupporter) {
      setViewingSupporter(selectedSupporter);
      setViewDialogOpen(true);
    }
    handleMenuClose();
  };

  const handleHistory = () => {
    if (selectedSupporter) {
      setHistorySupporter(selectedSupporter);
      setHistoryDialogOpen(true);
    }
    handleMenuClose();
  };

  const handleHistoryClose = () => {
    setHistoryDialogOpen(false);
    setHistorySupporter(null);
  };

  const handleChangeSubordination = () => {
    if (selectedSupporter) {
      setSubordinationSupporter(selectedSupporter);
      setChangeSubordinationDialogOpen(true);
    }
    handleMenuClose();
  };

  const handleChangeSubordinationClose = () => {
    setChangeSubordinationDialogOpen(false);
    setSubordinationSupporter(null);
  };

  const handleChangeSubordinationSuccess = () => {
    toast.success('Subordinação alterada com sucesso!');
    loadSupporters();
    handleChangeSubordinationClose();
  };

  const handleViewClose = () => {
    setViewDialogOpen(false);
    setViewingSupporter(null);
  };

  // Função auxiliar para buscar o nome do líder
  const getLeaderName = (subordinateOf) => {
    if (!subordinateOf) return 'Líder';
    const leader = supporters.find(s => s.id === subordinateOf);
    return leader ? leader.name : 'Líder não encontrado';
  };

  const handleEdit = () => {
    if (selectedSupporter) {
      // Verificar se é o Principal e se o usuário não é administrador
      if (selectedSupporter.subordinateOf === null && user?.role !== 'admin') {
        toast.error('Apenas o administrador pode editar o Principal!');
        handleMenuClose();
        return;
      }
      
      setEditingSupporter(selectedSupporter);
      setFormDialogOpen(true);
    }
    handleMenuClose();
  };

  const handleDeleteClick = () => {
    // Verificar se é o Principal (não pode ser excluído)
    if (selectedSupporter?.subordinateOf === null) {
      toast.error('O Principal não pode ser excluído do sistema!');
      handleMenuClose();
      return;
    }
    
    setSupporterForAction(selectedSupporter);
    setActionType('delete');
    setActionConfirmDialogOpen(true);
    handleMenuClose();
  };

  const handleInactivateClick = () => {
    setSupporterForAction(selectedSupporter);
    setActionType('inactivate');
    setActionConfirmDialogOpen(true);
    handleMenuClose();
  };

  const handleActivateClick = () => {
    setSupporterForAction(selectedSupporter);
    setActionType('activate');
    setActionConfirmDialogOpen(true);
    handleMenuClose();
  };

  const handleDeleteConfirm = async () => {
    if (supporterToDelete) {
      try {
        await supporterService.deleteSupporter(supporterToDelete.id);
        toast.success('Apoiador excluído com sucesso!');
        loadSupporters();
      } catch (error) {
        toast.error('Erro ao excluir apoiador');
      }
    }
    setDeleteDialogOpen(false);
    setSupporterToDelete(null);
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setSupporterToDelete(null);
  };

  // Handlers para o novo componente de confirmação
  const handleActionConfirm = async (actionData) => {
    try {
      if (actionData.success) {
        const actionText = actionType === 'delete' ? 'excluído' : 
                          actionType === 'activate' ? 'ativado' : 'inativado';
        toast.success(`Apoiador ${actionText} com sucesso!`);
        loadSupporters();
      }
    } catch (error) {
      const actionText = actionType === 'delete' ? 'excluir' : 
                        actionType === 'activate' ? 'ativar' : 'inativar';
      toast.error(`Erro ao ${actionText} apoiador`);
    }
    setActionConfirmDialogOpen(false);
    setSupporterForAction(null);
    setActionType('');
  };

  const handleActionCancel = () => {
    setActionConfirmDialogOpen(false);
    setSupporterForAction(null);
    setActionType('');
  };

  // Handlers de exclusão em massa
  const handleDeleteAllClick = () => {
    setDeleteAllDialogOpen(true);
  };

  const handleDeleteAllConfirm = async () => {
    try {
      setLoading(true);
      const result = await supporterService.deleteAllSupporters();
      toast.success(result.message);
      loadSupporters();
    } catch (error) {
      toast.error('Erro ao excluir apoiadores');
    } finally {
      setLoading(false);
      setDeleteAllDialogOpen(false);
    }
  };

  const handleDeleteAllCancel = () => {
    setDeleteAllDialogOpen(false);
  };

  // Handlers de correção de CEPs
  const handleFixCEPs = () => {
    setCepFixDialogOpen(true);
    setCepFixResults(null);
  };

  const handleFixCEPsConfirm = async () => {
    try {
      setCepFixLoading(true);
      
      // Importar a função de correção
      const { fixSupporterCEPs } = await import('../../scripts/fixSupporterCEPs.js');
      
      // Executar correção
      const results = await fixSupporterCEPs();
      
      setCepFixResults(results);
      
      if (results.corrected > 0) {
        toast.success(`${results.corrected} CEPs foram corrigidos com sucesso!`);
        loadSupporters(); // Recarregar lista
      } else {
        toast.info('Todos os CEPs já estão válidos!');
      }
      
    } catch (error) {
      console.error('Erro ao corrigir CEPs:', error);
      toast.error('Erro ao corrigir CEPs: ' + error.message);
    } finally {
      setCepFixLoading(false);
    }
  };

  const handleFixCEPsCancel = () => {
    setCepFixDialogOpen(false);
    setCepFixResults(null);
  };

  // Handlers do formulário
  const handleAddSupporter = () => {
    setEditingSupporter(null);
    setFormDialogOpen(true);
  };

  const handleFormSave = async (supporterData) => {
    try {
      setFormLoading(true);
      
      if (editingSupporter) {
        await supporterService.updateSupporter(editingSupporter.id, supporterData);
        toast.success('Apoiador atualizado com sucesso!');
      } else {
        await supporterService.createSupporter(supporterData);
        toast.success('Apoiador cadastrado com sucesso!');
      }
      
      setFormDialogOpen(false);
      setEditingSupporter(null);
      loadSupporters();
    } catch (error) {
      toast.error(editingSupporter ? 'Erro ao atualizar apoiador' : 'Erro ao cadastrar apoiador');
    } finally {
      setFormLoading(false);
    }
  };

  const handleFormCancel = () => {
    setFormDialogOpen(false);
    setEditingSupporter(null);
  };

  // Handler para exportar CSV
  const handleExportCSV = async () => {
    try {
      const filters = {
        search: searchTerm,
        status: statusFilter,
        city: cityFilter,
        neighborhood: neighborhoodFilter
      };
      
      const csvContent = await supporterService.exportToCSV(filters);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `apoiadores_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('Dados exportados com sucesso!');
    } catch (error) {
      toast.error('Erro ao exportar dados');
    }
  };

  // Handler para importação CSV
  const handleCSVImport = async (supporters) => {
    try {
      const results = await supporterService.importSupportersFromCSV(
        supporters, 
        user?.hierarchicalRole || user?.role, 
        user?.id
      );
      
      if (results.success.length > 0) {
        toast.success(`${results.success.length} apoiadores importados com sucesso!`);
        loadSupporters(); // Recarregar a lista
      }
      
      if (results.errors.length > 0) {
        toast.error(`${results.errors.length} apoiadores não puderam ser importados. Verifique os dados.`);
        console.log('Erros de importação:', results.errors);
      }
      
      setCsvDialogOpen(false);
    } catch (error) {
      toast.error('Erro ao importar apoiadores: ' + error.message);
    }
  };

  // Handler para limpar filtros
  const handleClearFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
    setCityFilter('');
    setNeighborhoodFilter('');
    setLeaderFilter('');
    setLeadershipFilter('');
  };

  return (
    <Box sx={{ width: '100%', minWidth: '1200px' }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" component="h1" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Groups color="primary" />
              Apoiadores
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Gerencie e visualize todos os apoiadores cadastrados
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Exportar CSV">
              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={handleExportCSV}
              >
                Exportar
              </Button>
            </Tooltip>
            <Tooltip title="Atualizar">
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={loadSupporters}
                disabled={loading}
              >
                {loading ? <CircularProgress size={20} /> : 'Atualizar'}
              </Button>
            </Tooltip>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAddSupporter}
              disabled={!checkCanCreateSupporter(user?.hierarchicalRole || user?.role)}
            >
              Novo Apoiador
            </Button>
            <Button
              variant="outlined"
              startIcon={<UploadIcon />}
              onClick={() => setCsvDialogOpen(true)}
              disabled={!checkCanCreateSupporter(user?.hierarchicalRole || user?.role)}
            >
              Importar CSV
            </Button>
            {user?.role === 'admin' && (
              <>
                <Button
                  variant="outlined"
                  color="warning"
                  startIcon={<LocationOn />}
                  onClick={handleFixCEPs}
                  disabled={loading}
                >
                  Corrigir CEPs
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<DeleteSweep />}
                  onClick={handleDeleteAllClick}
                  disabled={loading}
                >
                  Excluir Todos
                </Button>
              </>
            )}
          </Box>
        </Box>

        {/* Cards de Estatísticas */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card elevation={2}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="overline">
                      Total de Apoiadores
                    </Typography>
                    <Typography variant="h4" component="div">
                      {totalCount}
                    </Typography>
                  </Box>
                  <Dashboard color="primary" sx={{ fontSize: 40 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card elevation={2}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="overline">
                      Ativos
                    </Typography>
                    <Typography variant="h4" component="div" color="success.main">
                      {supporters.filter(s => s.status === 'active').length}
                    </Typography>
                  </Box>
                  <CheckCircle color="success" sx={{ fontSize: 40 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card elevation={2}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="overline">
                      Pendentes
                    </Typography>
                    <Typography variant="h4" component="div" color="warning.main">
                      {supporters.filter(s => s.status === 'pending').length}
                    </Typography>
                  </Box>
                  <HourglassEmpty color="warning" sx={{ fontSize: 40 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card elevation={2}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="overline">
                      Líderes
                    </Typography>
                    <Typography variant="h4" component="div" color="primary.main">
                      {supporters.filter(s => supporters.some(sub => sub.subordinateOf === s.id)).length}
                    </Typography>
                  </Box>
                  <TrendingUp color="primary" sx={{ fontSize: 40 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* Filtros */}
      <Card elevation={2} sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <FilterIcon color="primary" />
            Filtros de Busca
          </Typography>
          <Divider sx={{ mb: 2 }} />
          
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                placeholder="Buscar por nome, CPF, telefone ou e-mail..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                }}
              />
            </Grid>
            
            <Grid item xs={12} md={1.5}>
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  label="Status"
                >
                  <MenuItem value="">Todos</MenuItem>
                  <MenuItem value="active">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <CheckCircle color="success" fontSize="small" />
                      Ativo
                    </Box>
                  </MenuItem>
                  <MenuItem value="pending">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <HourglassEmpty color="warning" fontSize="small" />
                      Pendente
                    </Box>
                  </MenuItem>
                  <MenuItem value="inactive">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Cancel color="error" fontSize="small" />
                      Inativo
                    </Box>
                  </MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={1.5}>
              <FormControl fullWidth>
                <InputLabel>Função</InputLabel>
                <Select
                  value={leaderFilter}
                  onChange={(e) => setLeaderFilter(e.target.value)}
                  label="Função"
                >
                  <MenuItem value="">Todos</MenuItem>
                  <MenuItem value="Principal">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Star sx={{ color: '#FF8C00' }} fontSize="small" />
                      Principal
                    </Box>
                  </MenuItem>
                  <MenuItem value="Coordenador Geral">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <TrendingUp sx={{ color: '#003366' }} fontSize="small" />
                      Coordenador Geral
                    </Box>
                  </MenuItem>
                  <MenuItem value="Coordenador Regional">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <TrendingUp sx={{ color: '#87CEEB' }} fontSize="small" />
                      Coordenador Regional
                    </Box>
                  </MenuItem>
                  <MenuItem value="Líder">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <TrendingUp sx={{ color: '#006400' }} fontSize="small" />
                      Líder
                    </Box>
                  </MenuItem>
                  <MenuItem value="Apoiador">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Person sx={{ color: '#D3D3D3' }} fontSize="small" />
                      Apoiador
                    </Box>
                  </MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={1.5}>
              <TextField
                fullWidth
                label="Cidade"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} md={1.5}>
              <TextField
                fullWidth
                label="Bairro"
                value={neighborhoodFilter}
                onChange={(e) => setNeighborhoodFilter(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} md={2.5}>
              <Autocomplete
                fullWidth
                options={supporters.filter(s => s.hierarchicalRole !== 'Apoiador')}
                getOptionLabel={(option) => `${option.name} (${option.hierarchicalRole || 'Apoiador'})`}
                value={supporters.find(s => s.id === leadershipFilter) || null}
                onChange={(event, newValue) => {
                  setLeadershipFilter(newValue ? newValue.id : '');
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Buscar por Liderança"
                    placeholder="Selecione um líder..."
                  />
                )}
                renderOption={(props, option) => (
                  <Box component="li" {...props}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {option.hierarchicalRole === 'Principal' && <Star sx={{ color: '#FF8C00' }} fontSize="small" />}
                      {option.hierarchicalRole === 'Coordenador Geral' && <TrendingUp sx={{ color: '#003366' }} fontSize="small" />}
                      {option.hierarchicalRole === 'Coordenador Regional' && <TrendingUp sx={{ color: '#87CEEB' }} fontSize="small" />}
                      {option.hierarchicalRole === 'Líder' && <TrendingUp sx={{ color: '#006400' }} fontSize="small" />}
                      <Box>
                        <Typography variant="body2">{option.name}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {option.hierarchicalRole || 'Apoiador'}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                )}
              />
            </Grid>

            <Grid item xs={12} md={1.5}>
              <Button
                variant="outlined"
                onClick={handleClearFilters}
                fullWidth
                startIcon={<Cancel />}
              >
                Limpar Filtros
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Mensagem de erro */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Tabela */}
      <Paper sx={{ height: 'calc(100vh - 280px)', width: '100%', minWidth: '1200px', minHeight: 600, overflow: 'auto' }}>
        <DataGrid
          rows={supporters}
          columns={columns}
          loading={loading}
          paginationMode="server"
          rowCount={totalCount}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          rowsPerPageOptions={[10, 25, 50, 100]}
          checkboxSelection
          disableSelectionOnClick
          sx={{
            '& .MuiDataGrid-cell:hover': {
              color: 'primary.main',
            },
          }}
        />
      </Paper>

      {/* FAB para adicionar apoiador (mobile) */}
      <Fab
        color="primary"
        aria-label="add"
        onClick={handleAddSupporter}
        sx={{
          position: 'fixed',
          bottom: 16,
          right: 16,
          display: { xs: 'flex', md: 'none' }
        }}
      >
        <PersonIcon />
      </Fab>

      {/* Menu de Ações */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleView}>
          <ViewIcon sx={{ mr: 1 }} />
          Visualizar
        </MenuItem>
        <MenuItem onClick={handleHistory}>
           <History sx={{ mr: 1 }} />
           Histórico
         </MenuItem>
        <MenuItem 
          onClick={handleChangeSubordination}
          disabled={!canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters)}
          sx={{ 
            color: !canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters) ? 'text.disabled' : 'primary.main' 
          }}
        >
          <SwapHoriz sx={{ mr: 1 }} />
          {!canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters) ? 'Sem permissão para alterar' : 'Alterar Subordinação'}
        </MenuItem>
        <MenuItem 
          onClick={handleEdit}
          disabled={!canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters)}
          sx={{ 
            color: !canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters) ? 'text.disabled' : 'inherit' 
          }}
        >
          <EditIcon sx={{ mr: 1 }} />
          {!canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters) ? 'Sem permissão para editar' : 'Editar'}
        </MenuItem>
        {/* Mostrar Ativar ou Inativar baseado no status */}
        {selectedSupporter?.status === 'active' ? (
          <MenuItem 
            onClick={handleInactivateClick} 
            disabled={!canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters)}
            sx={{ 
              color: !canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters) ? 'text.disabled' : 'warning.main' 
            }}
          >
            <BlockIcon sx={{ mr: 1 }} />
            {!canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters) ? 'Sem permissão para inativar' : 'Inativar'}
          </MenuItem>
        ) : (
          <MenuItem 
            onClick={handleActivateClick} 
            disabled={!canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters)}
            sx={{ 
              color: !canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters) ? 'text.disabled' : 'success.main' 
            }}
          >
            <ActivateIcon sx={{ mr: 1 }} />
            {!canEditSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters) ? 'Sem permissão para ativar' : 'Ativar'}
          </MenuItem>
        )}
        <MenuItem 
          onClick={handleDeleteClick} 
          disabled={!canDeleteSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters)}
          sx={{ 
            color: !canDeleteSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters) ? 'text.disabled' : 'error.main' 
          }}
        >
          <DeleteIcon sx={{ mr: 1 }} />
          {!canDeleteSupporter(user?.hierarchicalRole || user?.role, user?.id, selectedSupporter, supporters) ? 'Sem permissão para excluir' : 'Excluir'}
        </MenuItem>
      </Menu>

      {/* Dialog do Formulário */}
      <Dialog
        open={formDialogOpen}
        onClose={handleFormCancel}
        maxWidth="lg"
        fullWidth
        fullScreen={window.innerHeight < 800}
        scroll="paper"
        PaperProps={{
          sx: {
            maxHeight: window.innerHeight < 800 ? '100vh' : '90vh',
            overflow: 'auto',
            display: 'flex',
            flexDirection: 'column'
          }
        }}
      >
        <SupporterForm
          supporter={editingSupporter}
          onSave={handleFormSave}
          onCancel={handleFormCancel}
          loading={formLoading}
        />
      </Dialog>

      {/* Dialog de Confirmação de Exclusão */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
      >
        <DialogTitle>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <Typography>
            Tem certeza que deseja excluir o apoiador "{supporterToDelete?.name}"?
            Esta ação não pode ser desfeita.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel}>
            Cancelar
          </Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Excluir
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog de Confirmação de Exclusão em Massa */}
      <Dialog
        open={deleteAllDialogOpen}
        onClose={handleDeleteAllCancel}
      >
        <DialogTitle>Confirmar Exclusão em Massa</DialogTitle>
        <DialogContent>
          <Typography>
            Tem certeza que deseja excluir TODOS os apoiadores cadastrados?
          </Typography>
          <Typography sx={{ mt: 2, fontWeight: 'bold', color: 'error.main' }}>
            ⚠️ Esta ação não pode ser desfeita e irá remover todos os apoiadores, 
            exceto "O Principal".
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteAllCancel}>
            Cancelar
          </Button>
          <Button 
            onClick={handleDeleteAllConfirm} 
            color="error" 
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Excluir Todos'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog de Visualização */}
      <Dialog
        open={viewDialogOpen}
        onClose={handleViewClose}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <PersonIcon />
            Detalhes do Apoiador
          </Box>
        </DialogTitle>
        <DialogContent>
          {viewingSupporter && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
              {/* Informações Pessoais */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom color="primary">
                  Informações Pessoais
                </Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Nome</Typography>
                <Typography variant="body1" fontWeight="medium">{viewingSupporter.name}</Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">CPF</Typography>
                <Typography variant="body1" fontWeight="medium">{formatCPF(viewingSupporter.cpf)}</Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Telefone</Typography>
                <Typography variant="body1" fontWeight="medium">{viewingSupporter.phone}</Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">E-mail</Typography>
                <Typography variant="body1" fontWeight="medium">{viewingSupporter.email}</Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Idade</Typography>
                <Typography variant="body1" fontWeight="medium">{viewingSupporter.age} anos</Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Status</Typography>
                <Chip
                  label={statusLabels[viewingSupporter.status]}
                  color={statusColors[viewingSupporter.status]}
                  size="small"
                />
              </Grid>

              {/* Endereço */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom color="primary" sx={{ mt: 2 }}>
                  Endereço
                </Typography>
              </Grid>
              
              <Grid item xs={12} md={8}>
                <Typography variant="body2" color="text.secondary">Endereço</Typography>
                <Typography variant="body1" fontWeight="medium">
                  {viewingSupporter.address}, {viewingSupporter.number}
                  {viewingSupporter.complement && ` - ${viewingSupporter.complement}`}
                </Typography>
              </Grid>
              
              <Grid item xs={12} md={4}>
                <Typography variant="body2" color="text.secondary">CEP</Typography>
                <Typography variant="body1" fontWeight="medium">{viewingSupporter.cep}</Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Bairro</Typography>
                <Typography variant="body1" fontWeight="medium">{viewingSupporter.neighborhood}</Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Cidade</Typography>
                <Typography variant="body1" fontWeight="medium">{viewingSupporter.city} - {viewingSupporter.state}</Typography>
              </Grid>

              {/* Informações Profissionais */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom color="primary" sx={{ mt: 2 }}>
                  Informações Profissionais
                </Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Profissão</Typography>
                <Typography variant="body1" fontWeight="medium">{viewingSupporter.profession}</Typography>
              </Grid>

              {/* Hierarquia */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom color="primary" sx={{ mt: 2 }}>
                  Hierarquia
                </Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Função</Typography>
                <Typography variant="body1" fontWeight="medium">
                  {getLeaderName(viewingSupporter.subordinateOf)}
                </Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Subordinado a</Typography>
                <Typography variant="body1" fontWeight="medium">
                  {viewingSupporter.subordinateOf ? getLeaderName(viewingSupporter.subordinateOf) : 'Nenhum (é líder)'}
                </Typography>
              </Grid>



              {/* Observações */}
              {viewingSupporter.notes && (
                <>
                  <Grid item xs={12}>
                    <Typography variant="h6" gutterBottom color="primary" sx={{ mt: 2 }}>
                      Observações
                    </Typography>
                  </Grid>
                  
                  <Grid item xs={12}>
                    <Typography variant="body1">{viewingSupporter.notes}</Typography>
                  </Grid>
                </>
              )}

              {/* Informações de Sistema */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom color="primary" sx={{ mt: 2 }}>
                  Informações do Sistema
                </Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Data de Cadastro</Typography>
                <Typography variant="body1" fontWeight="medium">
                  {new Date(viewingSupporter.createdAt).toLocaleDateString('pt-BR')}
                </Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Última Atualização</Typography>
                <Typography variant="body1" fontWeight="medium">
                  {new Date(viewingSupporter.updatedAt).toLocaleDateString('pt-BR')}
                </Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">LGPD Aceito</Typography>
                <Chip
                  label={viewingSupporter.lgpdAccepted ? 'Sim' : 'Não'}
                  color={viewingSupporter.lgpdAccepted ? 'success' : 'error'}
                  size="small"
                />
              </Grid>
              
              {viewingSupporter.lgpdDate && (
                <Grid item xs={12} md={6}>
                  <Typography variant="body2" color="text.secondary">Data LGPD</Typography>
                  <Typography variant="body1" fontWeight="medium">
                    {new Date(viewingSupporter.lgpdDate).toLocaleDateString('pt-BR')}
                  </Typography>
                </Grid>
              )}
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleViewClose}>
            Fechar
          </Button>
          <Button 
            onClick={() => {
              handleViewClose();
              setEditingSupporter(viewingSupporter);
              setFormDialogOpen(true);
            }}
            variant="contained"
            startIcon={<EditIcon />}
          >
            Editar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Componente de Confirmação de Ação */}
      <SupporterActionConfirmDialog
        open={actionConfirmDialogOpen}
        supporter={supporterForAction}
        action={actionType}
        onConfirm={handleActionConfirm}
        onClose={handleActionCancel}
      />

      {/* Dialog de Histórico */}
      <SupporterHistoryDialog
        open={historyDialogOpen}
        supporter={historySupporter}
        onClose={handleHistoryClose}
      />

      {/* Dialog de Alteração de Subordinação */}
      <ChangeSubordinationDialog
        open={changeSubordinationDialogOpen}
        supporter={subordinationSupporter}
        onClose={handleChangeSubordinationClose}
        onSuccess={handleChangeSubordinationSuccess}
      />

      {/* Dialog de Importação CSV */}
      <Dialog
        open={csvDialogOpen}
        onClose={() => setCsvDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Importar Apoiadores via CSV
        </DialogTitle>
        <DialogContent>
          <CSVUpload
            onImport={handleCSVImport}
            onCancel={() => setCsvDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Dialog de Correção de CEPs */}
      <Dialog
        open={cepFixDialogOpen}
        onClose={handleFixCEPsCancel}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LocationOn color="warning" />
            Correção de CEPs
          </Box>
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Esta função irá verificar todos os CEPs cadastrados e corrigir automaticamente aqueles que estão inválidos,
            utilizando CEPs válidos baseados na cidade e bairro de cada apoiador.
          </DialogContentText>
          
          {cepFixLoading && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, my: 2 }}>
              <CircularProgress size={24} />
              <Typography>Verificando e corrigindo CEPs...</Typography>
            </Box>
          )}
          
          {cepFixResults && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6" gutterBottom color="primary">
                Resultado da Correção
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="primary">
                      {cepFixResults.total}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total de Apoiadores
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="error">
                      {cepFixResults.invalid}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      CEPs Inválidos
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="success">
                      {cepFixResults.corrected}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      CEPs Corrigidos
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="info">
                      {cepFixResults.total - cepFixResults.invalid}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      CEPs Válidos
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>
              
              {cepFixResults.corrections && cepFixResults.corrections.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    Correções Realizadas:
                  </Typography>
                  <Box sx={{ maxHeight: 200, overflow: 'auto' }}>
                    {cepFixResults.corrections.map((correction, index) => (
                      <Box key={index} sx={{ mb: 1, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
                        <Typography variant="body2">
                          <strong>{correction.name}</strong> - {correction.city}/{correction.neighborhood}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {correction.oldCEP || 'sem CEP'} → {correction.newCEP}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleFixCEPsCancel}>
            {cepFixResults ? 'Fechar' : 'Cancelar'}
          </Button>
          {!cepFixResults && (
            <Button 
              onClick={handleFixCEPsConfirm}
              variant="contained"
              color="warning"
              disabled={cepFixLoading}
              startIcon={cepFixLoading ? <CircularProgress size={20} /> : <LocationOn />}
            >
              {cepFixLoading ? 'Corrigindo...' : 'Corrigir CEPs'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Supporters;