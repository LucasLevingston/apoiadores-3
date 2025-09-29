import React, { useState } from 'react';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  AccountTree as HierarchyIcon,
  Assessment as ReportsIcon,
  Map as MapIcon,
  Event as EventIcon,
  CheckCircle as PresenceIcon,
  SupervisorAccount as UsersIcon,
  Security as SecurityIcon,
  Logout as LogoutIcon,
  AccountCircle,
  HourglassEmpty as PendingIcon,
  VpnKey as PasswordIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import NotificationBadge from '../NotificationBadge';
import ElectionBanner from '../ElectionBanner';

const drawerWidth = 240;

const menuItems = [
  { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard', roles: ['admin', 'principal', 'coordenador_geral', 'coordenador_regional', 'lider'] },
  { text: 'Apoiadores', icon: <PeopleIcon />, path: '/apoiadores', roles: ['admin', 'principal', 'coordenador_geral', 'coordenador_regional', 'lider'] },
  { text: 'Hierarquia', icon: <HierarchyIcon />, path: '/hierarquia', roles: ['admin', 'principal', 'coordenador_geral', 'coordenador_regional', 'lider'] },
  { text: 'Relatórios', icon: <ReportsIcon />, path: '/relatorios', roles: ['admin', 'principal', 'coordenador_geral', 'coordenador_regional', 'lider'] },
  { text: 'Mapas', icon: <MapIcon />, path: '/mapas', roles: ['admin', 'principal', 'coordenador_geral', 'coordenador_regional', 'lider'] },
  { text: 'Agenda', icon: <EventIcon />, path: '/agenda', roles: ['admin', 'principal', 'coordenador_geral', 'coordenador_regional', 'lider', 'apoiador'] },
  { text: 'Presenças', icon: <PresenceIcon />, path: '/presencas', roles: ['admin', 'principal', 'coordenador_geral', 'coordenador_regional', 'lider'] },
  { text: 'Solicitações Pendentes', icon: <PendingIcon />, path: '/solicitacoes-pendentes', roles: ['principal', 'coordenador_geral', 'coordenador_regional', 'lider'] },
  { text: 'LGPD Admin', icon: <SecurityIcon />, path: '/lgpd-admin', roles: ['admin', 'principal', 'coordenador_geral', 'coordenador_regional', 'lider'] },
  { text: 'Usuários', icon: <UsersIcon />, path: '/usuarios', roles: ['admin', 'principal', 'coordenador_geral'] },
];

function Layout({ children }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, hasPermission } = useAuthStore();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    handleProfileMenuClose();
  };

  const drawer = (
    <div>
      <Toolbar>
        <Typography variant="h6" noWrap component="div">
          Gestão Apoiadores
        </Typography>
      </Toolbar>
      <Divider />
      <List>
        {menuItems
          .filter(item => item.roles.includes(user?.role))
          .map((item) => (
            <ListItem key={item.text} disablePadding>
              <ListItemButton
                selected={location.pathname === item.path}
                onClick={() => {
                  navigate(item.path);
                  if (isMobile) {
                    setMobileOpen(false);
                  }
                }}
              >
                <ListItemIcon>
                  {item.path === '/solicitacoes-pendentes' ? (
                    <NotificationBadge>{item.icon}</NotificationBadge>
                  ) : (
                    item.icon
                  )}
                </ListItemIcon>
                <ListItemText primary={item.text} />
              </ListItemButton>
            </ListItem>
          ))}
      </List>
    </div>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <ElectionBanner />
      
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          top: 64, // Ajustar para ficar abaixo do banner
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            {menuItems.find(item => item.path === location.pathname)?.text || 'Sistema'}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="body2">
              {user?.name}
            </Typography>
            <IconButton
              size="large"
              aria-label="account of current user"
              aria-controls="menu-appbar"
              aria-haspopup="true"
              onClick={handleProfileMenuOpen}
              color="inherit"
            >
              <Avatar sx={{ width: 32, height: 32 }}>
                <AccountCircle />
              </Avatar>
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>
      
      <Menu
        id="menu-appbar"
        anchorEl={anchorEl}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        keepMounted
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        open={Boolean(anchorEl)}
        onClose={handleProfileMenuClose}
      >
        <MenuItem onClick={() => {
          navigate('/alterar-senha');
          handleProfileMenuClose();
        }}>
          <ListItemIcon>
            <PasswordIcon fontSize="small" />
          </ListItemIcon>
          Alterar Senha
        </MenuItem>
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Sair
        </MenuItem>
      </Menu>

      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
        aria-label="mailbox folders"
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, md: 3 },
          width: { md: `calc(100% - ${drawerWidth}px)` },
          mt: 16, // Ajustado para acomodar banner fixo + AppBar
          maxWidth: '100%',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

export default Layout;