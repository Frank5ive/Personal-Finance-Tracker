import { Button, Container, Dropdown, Nav, Navbar } from "react-bootstrap";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import Notifications from "./Notifications";

const links = [
  ["/dashboard", "speedometer2", "Dashboard"],
  ["/transactions", "list-ul", "Transactions"],
  ["/budgets", "pie-chart", "Budgets"],
  ["/goals", "bullseye", "Goals"],
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  return (
    <>
      <Navbar expand="md" className="bg-body-tertiary border-bottom sticky-top" collapseOnSelect>
        <Container>
          <Navbar.Brand as={NavLink} to="/dashboard" className="fw-semibold"><i className="bi bi-graph-up-arrow text-primary me-2" />Finance Tracker</Navbar.Brand>
          <Navbar.Toggle aria-controls="main-nav" />
          <Navbar.Collapse id="main-nav">
            <Nav className="me-auto">
              {links.map(([to, icon, label]) => (
                <Nav.Link key={to} as={NavLink} to={to} eventKey={to}><i className={`bi bi-${icon} me-1`} />{label}</Nav.Link>
              ))}
            </Nav>
            <div className="d-flex align-items-center gap-2 mt-2 mt-md-0">
              <Notifications />
              <Button variant="outline-secondary" size="sm" onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
                <i className={`bi bi-${theme === "dark" ? "sun" : "moon-stars"}`} />
              </Button>
              <Dropdown align="end">
                <Dropdown.Toggle variant="primary" size="sm"><i className="bi bi-person-circle me-1" />{user.username}</Dropdown.Toggle>
                <Dropdown.Menu>
                  <Dropdown.Item onClick={() => navigate("/settings")}><i className="bi bi-gear me-2" />Settings</Dropdown.Item>
                  <Dropdown.Divider />
                  <Dropdown.Item onClick={() => { logout(); navigate("/"); }}><i className="bi bi-box-arrow-right me-2" />Log out</Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </div>
          </Navbar.Collapse>
        </Container>
      </Navbar>
      <Container as="main" className="py-4"><Outlet /></Container>
    </>
  );
}
