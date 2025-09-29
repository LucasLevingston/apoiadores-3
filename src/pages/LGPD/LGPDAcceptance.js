import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Checkbox,
  FormControlLabel,
  Container,
  Alert,
  Divider,
  Card,
  CardContent,
  Grid,
  Chip,
  CircularProgress,
} from '@mui/material';
import { 
  Security as SecurityIcon,
  Verified as VerifiedIcon,
  DeviceHub as DeviceIcon,
  LocationOn as LocationIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import lgpdService from '../../services/lgpdService';
import supporterService from '../../services/supporterService';

function LGPDAcceptance() {
  const { token } = useParams();
  const [accepted, setAccepted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenData, setTokenData] = useState(null);
  const [deviceInfo, setDeviceInfo] = useState(null);
  const [ipInfo, setIpInfo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [acceptanceResult, setAcceptanceResult] = useState(null);

  useEffect(() => {
    validateTokenAndLoadInfo();
  }, [token]);

  const validateTokenAndLoadInfo = async () => {
    try {
      setLoading(true);
      
      // Validar token
      const tokenValidation = lgpdService.validateToken(token);
      if (!tokenValidation.valid) {
        toast.error(tokenValidation.error);
        setTokenValid(false);
        return;
      }
      
      setTokenValid(true);
      setTokenData(tokenValidation.data);
      
      // Obter informações do dispositivo
      const device = lgpdService.getDeviceInfo();
      setDeviceInfo(device);
      
      // Obter informações de IP
      const ip = await lgpdService.getClientIP();
      setIpInfo(ip);
      
    } catch (error) {
      console.error('Erro ao validar token:', error);
      toast.error('Erro ao carregar página de aceite');
      setTokenValid(false);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!accepted) {
      toast.error('Você deve aceitar os termos para continuar');
      return;
    }

    try {
      setSubmitting(true);
      
      const acceptanceData = {
        acceptedTerms: true,
        additionalConsents: {
          marketing: false, // Pode ser expandido conforme necessário
          analytics: true
        }
      };
      
      const result = await lgpdService.registerAcceptance(token, acceptanceData);
      
      if (result.success) {
        // Atualizar status do apoiador
        await supporterService.updateSupporterLGPDStatus(
          tokenData.supporterId, 
          true, 
          result.acceptanceId
        );
        
        setAcceptanceResult(result);
        setSubmitted(true);
        toast.success('Aceite registrado com sucesso!');
      }
      
    } catch (error) {
      console.error('Erro ao registrar aceite:', error);
      toast.error('Erro ao registrar aceite: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Validando token de aceite...
        </Typography>
      </Container>
    );
  }

  if (!tokenValid) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h4" color="error.main" gutterBottom>
            ⚠️ Token Inválido
          </Typography>
          <Typography variant="body1">
            O link de aceite LGPD é inválido, expirado ou já foi utilizado.
            Entre em contato com o responsável para obter um novo link.
          </Typography>
        </Paper>
      </Container>
    );
  }

  if (submitted) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <VerifiedIcon sx={{ fontSize: 80, color: 'success.main', mb: 2 }} />
            <Typography variant="h4" color="success.main" gutterBottom>
              Aceite Registrado com Sucesso
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Seu consentimento foi registrado de forma segura e seu cadastro foi finalizado.
            </Typography>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Typography variant="h6" gutterBottom>
            Comprovante de Aceite
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary">
                    ID do Aceite
                  </Typography>
                  <Typography variant="body1" fontFamily="monospace">
                    {acceptanceResult?.acceptanceId}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary">
                    Hash de Prova Legal
                  </Typography>
                  <Typography variant="body1" fontFamily="monospace">
                    {acceptanceResult?.proofHash}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary">
                    Data/Hora do Aceite
                  </Typography>
                  <Typography variant="body1">
                    {new Date().toLocaleString('pt-BR')}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary">
                    IP de Origem
                  </Typography>
                  <Typography variant="body1">
                    {ipInfo?.ip}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Alert severity="success" sx={{ mt: 3 }}>
            <Typography variant="body2">
              <strong>Importante:</strong> Este aceite possui validade legal e foi registrado 
              com todas as informações técnicas necessárias para comprovação. 
              Você pode fechar esta página com segurança.
            </Typography>
          </Alert>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Paper sx={{ p: 4 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <SecurityIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
          <Typography variant="h4" gutterBottom>
            Consentimento para Tratamento de Dados Pessoais
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            Lei Geral de Proteção de Dados (LGPD) - Lei nº 13.709/2018
          </Typography>
        </Box>

        {/* Informações de Segurança */}
        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="body2">
            <strong>Link Seguro:</strong> Este formulário utiliza criptografia e token único para garantir a segurança dos seus dados.
          </Typography>
        </Alert>

        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card variant="outlined" sx={{ textAlign: 'center', p: 2 }}>
              <ScheduleIcon color="primary" />
              <Typography variant="caption" display="block">
                Data/Hora
              </Typography>
              <Typography variant="body2" fontWeight="bold">
                {new Date().toLocaleString('pt-BR')}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
             <Card variant="outlined" sx={{ textAlign: 'center', p: 2 }}>
               <LocationIcon color="primary" />
               <Typography variant="caption" display="block">
                 IP de Origem
               </Typography>
               <Typography variant="body2" fontWeight="bold">
                 {ipInfo?.ip || 'Carregando...'}
               </Typography>
             </Card>
           </Grid>
           <Grid item xs={12} md={3}>
             <Card variant="outlined" sx={{ textAlign: 'center', p: 2 }}>
               <DeviceIcon color="primary" />
               <Typography variant="caption" display="block">
                 Dispositivo
               </Typography>
               <Typography variant="body2" fontWeight="bold">
                 {deviceInfo?.platform || 'Carregando...'}
               </Typography>
             </Card>
           </Grid>
          <Grid item xs={12} md={3}>
            <Card variant="outlined" sx={{ textAlign: 'center', p: 2 }}>
              <VerifiedIcon color="primary" />
              <Typography variant="caption" display="block">
                Token Seguro
              </Typography>
              <Chip 
                label="Válido" 
                color="success" 
                size="small"
                sx={{ mt: 1 }}
              />
            </Card>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Typography variant="h5" gutterBottom>
          Termo de Consentimento LGPD
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
          1. Identificação do Controlador
        </Typography>
        <Typography variant="body2" paragraph>
          <strong>Razão Social:</strong> Sistema de Gestão de Apoiadores<br />
          <strong>Responsável:</strong> Administrador do Sistema<br />
          <strong>Contato DPO:</strong> dpo@apoiadores.com.br
        </Typography>

        <Typography variant="h6" gutterBottom>
          2. Dados Pessoais Coletados
        </Typography>
        <Typography variant="body2" paragraph>
          Os seguintes dados pessoais serão coletados e tratados:
        </Typography>
        <Box component="ul" sx={{ pl: 3 }}>
          <Typography component="li" variant="body2">Nome completo</Typography>
          <Typography component="li" variant="body2">CPF (Cadastro de Pessoa Física)</Typography>
          <Typography component="li" variant="body2">Endereço de e-mail</Typography>
          <Typography component="li" variant="body2">Número de telefone</Typography>
          <Typography component="li" variant="body2">Endereço residencial</Typography>
          <Typography component="li" variant="body2">Data de nascimento</Typography>
          <Typography component="li" variant="body2">Informações de participação em eventos</Typography>
          <Typography component="li" variant="body2">Dados de presença e frequência</Typography>
        </Box>

        <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
          3. Finalidades do Tratamento
        </Typography>
        <Typography variant="body2" paragraph>
          Seus dados pessoais serão utilizados para as seguintes finalidades:
        </Typography>
        <Box component="ul" sx={{ pl: 3 }}>
          <Typography component="li" variant="body2">Cadastro e gestão de apoiadores</Typography>
          <Typography component="li" variant="body2">Controle de presença em eventos e atividades</Typography>
          <Typography component="li" variant="body2">Comunicação sobre eventos, reuniões e atividades</Typography>
          <Typography component="li" variant="body2">Geração de relatórios estatísticos e de presença</Typography>
          <Typography component="li" variant="body2">Cumprimento de obrigações legais e regulamentares</Typography>
          <Typography component="li" variant="body2">Melhoria dos serviços prestados</Typography>
        </Box>

        <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
          4. Base Legal para o Tratamento
        </Typography>
        <Typography variant="body2" paragraph>
          O tratamento dos seus dados pessoais tem como base legal:
        </Typography>
        <Box component="ul" sx={{ pl: 3 }}>
          <Typography component="li" variant="body2">Consentimento do titular (Art. 7º, I da LGPD)</Typography>
          <Typography component="li" variant="body2">Execução de contrato ou procedimentos preliminares (Art. 7º, V da LGPD)</Typography>
          <Typography component="li" variant="body2">Cumprimento de obrigação legal (Art. 7º, II da LGPD)</Typography>
        </Box>

        <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
          5. Compartilhamento de Dados
        </Typography>
        <Typography variant="body2" paragraph>
          Seus dados pessoais não serão compartilhados com terceiros, exceto:
        </Typography>
        <Box component="ul" sx={{ pl: 3 }}>
          <Typography component="li" variant="body2">Quando necessário para cumprimento de obrigação legal</Typography>
          <Typography component="li" variant="body2">Por determinação judicial</Typography>
          <Typography component="li" variant="body2">Com seu consentimento expresso</Typography>
          <Typography component="li" variant="body2">Para proteção da vida ou da incolumidade física</Typography>
        </Box>

        <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
          6. Seus Direitos como Titular
        </Typography>
        <Typography variant="body2" paragraph>
          Conforme a LGPD, você possui os seguintes direitos:
        </Typography>
        <Box component="ul" sx={{ pl: 3 }}>
          <Typography component="li" variant="body2">Confirmação da existência de tratamento</Typography>
          <Typography component="li" variant="body2">Acesso aos dados pessoais</Typography>
          <Typography component="li" variant="body2">Correção de dados incompletos, inexatos ou desatualizados</Typography>
          <Typography component="li" variant="body2">Anonimização, bloqueio ou eliminação de dados desnecessários</Typography>
          <Typography component="li" variant="body2">Portabilidade dos dados a outro fornecedor</Typography>
          <Typography component="li" variant="body2">Eliminação dos dados tratados com base no consentimento</Typography>
          <Typography component="li" variant="body2">Revogação do consentimento</Typography>
          <Typography component="li" variant="body2">Informação sobre compartilhamento de dados</Typography>
        </Box>

        <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
          7. Segurança dos Dados
        </Typography>
        <Typography variant="body2" paragraph>
          Adotamos medidas técnicas e organizacionais adequadas para proteger seus dados pessoais contra:
        </Typography>
        <Box component="ul" sx={{ pl: 3 }}>
          <Typography component="li" variant="body2">Acessos não autorizados</Typography>
          <Typography component="li" variant="body2">Situações acidentais ou ilícitas de destruição, perda, alteração</Typography>
          <Typography component="li" variant="body2">Comunicação ou difusão indevida</Typography>
          <Typography component="li" variant="body2">Qualquer forma de tratamento inadequado ou ilícito</Typography>
        </Box>

        <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
          8. Retenção dos Dados
        </Typography>
        <Typography variant="body2" paragraph>
          Seus dados pessoais serão mantidos pelo período necessário para as finalidades descritas, 
          respeitando os prazos legais de retenção e os princípios da LGPD.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
          9. Contato
        </Typography>
        <Typography variant="body2" paragraph>
          Para exercer seus direitos ou esclarecer dúvidas sobre este termo, entre em contato:
        </Typography>
        <Box component="ul" sx={{ pl: 3 }}>
          <Typography component="li" variant="body2">E-mail: dpo@apoiadores.com.br</Typography>
          <Typography component="li" variant="body2">Telefone: (11) 9999-9999</Typography>
        </Box>

        <Divider sx={{ my: 4 }} />

        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="body2">
            <strong>Importante:</strong> Este consentimento será registrado com hash criptográfico, 
            data/hora, IP e informações do dispositivo para garantir validade legal.
          </Typography>
        </Alert>

        <FormControlLabel
          control={
            <Checkbox
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              color="primary"
              size="large"
            />
          }
          label={
            <Typography variant="body1">
              <strong>Declaro que li, compreendi e aceito integralmente os termos deste 
              Consentimento para Tratamento de Dados Pessoais</strong>, autorizando o 
              tratamento dos meus dados pessoais conforme descrito acima, em conformidade 
              com a Lei Geral de Proteção de Dados (LGPD).
            </Typography>
          }
          sx={{ alignItems: 'flex-start', mb: 3 }}
        />

        <Box sx={{ textAlign: 'center' }}>
          <Button
            variant="contained"
            color="primary"
            size="large"
            onClick={handleSubmit}
            disabled={!accepted || submitting}
            sx={{ minWidth: 250, py: 1.5 }}
            startIcon={submitting ? <CircularProgress size={20} /> : <VerifiedIcon />}
          >
            {submitting ? 'Registrando Aceite...' : 'Aceitar e Finalizar Cadastro'}
          </Button>
        </Box>

        <Typography variant="caption" display="block" textAlign="center" sx={{ mt: 2, color: 'text.secondary' }}>
          Token de Segurança: {token}
        </Typography>
      </Paper>
    </Container>
  );
}

export default LGPDAcceptance;