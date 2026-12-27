// Users, read-only: they come from the `users` option (static) or from the `auth` function
// of the host app (custom). Nobody is invited, edited or removed from the UI.
const authConfig = require('../auth/config');

module.exports = ({ conf, auth }) => {
  const roleName = roleKey => {
    const customRole = conf.roles.get(roleKey);
    return customRole ? customRole.name : null;
  };

  // User = { _id, email, firstname, lastname, thumbnail, role: 'admin' | 'member',
  //          role_key, role_name, methods: { password, email_code, sso } | null,
  //          is_active, last_seen_at }
  const formatUser = (user, { role, methods = null, isActive = true }) => ({
    ...auth.publicUser(user),
    role: role === 'admin' ? 'admin' : 'member',
    role_key: role,
    role_name: roleName(role),
    methods,
    is_active: isActive,
    last_seen_at: user.last_seen_at || null
  });

  // What a member may know about the others (for @mentions)
  const formatUserForMember = user => ({
    _id: user._id,
    firstname: user.firstname,
    lastname: user.lastname,
    thumbnail: user.thumbnail,
    is_active: user.is_active
  });

  // Static: the `users` option, in its order
  const listStatic = async () => {
    const rows = new Map();
    (await auth.listUsers()).forEach(user => rows.set(user.email, user));
    const users = [];
    for (const configured of conf.users) {
      const row = rows.get(configured.email) || await auth.ensureUser(configured);
      const methods = {
        password: !!configured.password,
        email_code: auth.canUseEmailCode(configured),
        sso: auth.hasSso
      };
      users.push(formatUser(row, {
        role: configured.role,
        methods,
        // Not active: no way to sign in (no password, or a code without mailer)
        isActive: methods.password || methods.email_code || methods.sso
      }));
    }
    return users;
  };

  // Custom: everyone the host app has let in, with the role they had on their last visit
  const listCustom = async () => {
    const rows = await auth.listUsers();
    return rows
      .filter(user => authConfig.isKnownRole(user.role, conf.roles))
      .map(user => formatUser(user, { role: user.role }));
  };

  const listAccessUsers = async () => {
    if (auth.mode === 'static') {
      return { users: await listStatic() };
    }
    return { users: await listCustom() };
  };

  const getUsers = async (req, res) => {
    const { users } = await listAccessUsers();

    res.json({
      users: req.bd.perms.is_admin ? users : users.map(formatUserForMember),
      count: users.length,
      // Where the list is managed: 'config' (the `users` option) or 'auth' (the host app)
      managed_by: auth.mode === 'static' ? 'config' : 'auth'
    });
  };

  return {
    listAccessUsers,
    getUsers
  };
};
