import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Grid,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Security as SecurityIcon,
  Person as PersonIcon,
  Link as LinkIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  ContentCopy as CopyIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import supporterService from '../../services/supporterService';
import lgpdService from '../../services/lgpdService';
import toast from 'react-hot-toast';

const LGPDAdmin = () => {
  const [statistics, setStatistics] = useState(null);
  const [pendingSupporters, setPendingSupporters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tokenDialogOpen, setTokenDialogOpen] = useState(false);
  const [selectedSupporter, setSelectedSupporter] = useState(null);
  const [generatedToken, setGeneratedToken] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsData, pendingData] = await Promise.all([
        supporterService.getLGPDStatistics(),
        supporterService.getSupportersPendingLGPD()
      ]);
      
      setStatistics(statsData);
      setPendingSupporters(pendingData.data);
    } catch (error) {
      console.error('Erro ao carregar dados LGPD:', error);
      toast.error('Erro ao carregar dados LGPD');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
    toast.success('Dados atualizados!');
  };

  const handleGenerateToken = async (supporter) => {
    try {
      const tokenData = await supporterService.generateLGPDTokenForSupporter(supporter.id);
      setGeneratedToken(tokenData);
      setSelectedSupporter(supporter);
      setTokenDialogOpen(true);
      toast.success('Token LGPD gerado com sucesso!');
    } catch (error) {
      console.error('Erro ao gerar token:', error);
      toast.error(error.message || 'Erro ao gerar token LGPD');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado para a área de transferência!');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'pending': return 'warning';
      case 'inactive': return 'error';
      default: return 'default';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'active': return 'Ativo';
      case 'pending': return 'Pendente';
      case 'inactive': return 'Inativo';
      default: return status;
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <SecurityIcon color="primary" sx={{ fontSize: 32 }} />
          <Typography variant="h4" component="h1">
            Administração LGPD
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={refreshing ? <CircularProgress size={20} /> : <RefreshIcon />}
          onClick={handleRefresh}
          disabled={refreshing}
        >
          Atualizar
        </Button>
      </Box>

      {/* Estatísticas */}
      {statistics && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PersonIcon color="primary" />
                  <Typography variant="h6">Total</Typography>
                </Box>
                <Typography variant="h4" color="primary">
                  {statistics.total}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Apoiadores cadastrados
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CheckCircleIcon color="success" />
                  <Typography variant="h6">Aceitos</Typography>
                </Box>
                <Typography variant="h4" color="success.main">
                  {statistics.accepted}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {statistics.acceptanceRate}% de aceitação
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <WarningIcon color="warning" />
                  <Typography variant="h6">Pendentes</Typography>
                </Box>
                <Typography variant="h4" color="warning.main">
                  {statistics.pending}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Aguardando aceite
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <WarningIcon color="error" />
                  <Typography variant="h6">Críticos</Typography>
                </Box>
                <Typography variant="h4" color="error.main">
                  {statistics.criticalIssues.activeSupportersWithoutLGPD}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Ativos sem LGPD
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Alertas */}
      {statistics?.criticalIssues.activeSupportersWithoutLGPD > 0 && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <Typography variant="h6">Atenção!</Typography>
          Existem {statistics.criticalIssues.activeSupportersWithoutLGPD} apoiadores ativos que ainda não aceitaram os termos LGPD.
          Isso pode representar um risco de conformidade.
        </Alert>
      )}

      {statistics?.criticalIssues.cannotBeActivated > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="h6">Apoiadores Bloqueados</Typography>
          {statistics.criticalIssues.cannotBeActivated} apoiadores não podem ser ativados pois não aceitaram os termos LGPD.
        </Alert>
      )}

      {/* Tabela de Apoiadores Pendentes */}
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Apoiadores Pendentes de Aceite LGPD
          </Typography>
          
          {pendingSupporters.length === 0 ? (
            <Alert severity="success">
              Todos os apoiadores aceitaram os termos LGPD! 🎉
            </Alert>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Nome</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Hierarquia</TableCell>
                    <TableCell>Ações</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {pendingSupporters.map((supporter) => (
                    <TableRow key={supporter.id}>
                      <TableCell>{supporter.name}</TableCell>
                      <TableCell>{supporter.email}</TableCell>
                      <TableCell>
                        <Chip
                          label={getStatusLabel(supporter.status)}
                          color={getStatusColor(supporter.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>{supporter.hierarchicalRole}</TableCell>
                      <TableCell>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<LinkIcon />}
                          onClick={() => handleGenerateToken(supporter)}
                        >
                          Gerar Link LGPD
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Dialog do Token */}
      <Dialog
        open={tokenDialogOpen}
        onClose={() => setTokenDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LinkIcon color="primary" />
            Link LGPD Gerado
          </Box>
        </DialogTitle>
        <DialogContent>
          {generatedToken && (
            <Box sx={{ mt: 2 }}>
              <Alert severity="info" sx={{ mb: 3 }}>
                <Typography variant="h6">Instruções</Typography>
                <Typography variant="body2">
                  Envie este link para o apoiador <strong>{selectedSupporter?.name}</strong> via email ou WhatsApp.
                  O link é válido por 7 dias e é único para este apoiador.
                </Typography>
              </Alert>

              <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 'bold' }}>
                Link de Aceite LGPD:
              </Typography>
              
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 1, 
                p: 2, 
                bgcolor: 'grey.100', 
                borderRadius: 1,
                mb: 2
              }}>
                <TextField
                  fullWidth
                  value={`${window.location.origin}/lgpd/${generatedToken.token}`}
                  variant="outlined"
                  size="small"
                  InputProps={{
                    readOnly: true,
                  }}
                />
                <Tooltip title="Copiar link">
                  <IconButton
                    onClick={() => copyToClipboard(`${window.location.origin}/lgpd/${generatedToken.token}`)}
                    color="primary"
                  >
                    <CopyIcon />
                  </IconButton>
                </Tooltip>
              </Box>

              <Typography variant="body2" color="text.secondary">
                <strong>Apoiador:</strong> {generatedToken.supporterName}<br />
                <strong>Email:</strong> {generatedToken.supporterEmail}<br />
                <strong>Expira em:</strong> {new Date(generatedToken.expiresAt).toLocaleString('pt-BR')}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTokenDialogOpen(false)}>
            Fechar
          </Button>
          <Button
            variant="contained"
            onClick={() => copyToClipboard(`${window.location.origin}/lgpd/${generatedToken?.token}`)}
            startIcon={<CopyIcon />}
          >
            Copiar Link
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default LGPDAdmin;