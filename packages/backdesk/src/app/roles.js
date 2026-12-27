// Custom roles, read-only: they are declared in the `roles` option (src/auth/config.js).
const license = require('../license');

module.exports = ({ conf, state, users }) => {
  const getRoles = async (req, res) => {
    const { users: accessUsers } = await users.listAccessUsers();
    const current = await state.getLicense();

    res.json({
      roles: Array.from(conf.roles.values()).map(role => ({
        _id: role.key,
        key: role.key,
        name: role.name,
        sections: role.authorized_sections,
        models: role.formatted_data.map(({ model, ...permissions }) => ({ slug: model, ...permissions })),
        dashboard_default: role.dashboard_default,
        dashboards: role.dashboards,
        members: accessUsers
          .filter(user => user.role_key === role.key)
          .map(user => ({
            _id: user._id,
            email: user.email,
            firstname: user.firstname,
            lastname: user.lastname,
            thumbnail: user.thumbnail
          }))
      })),
      // Without the Pro license the users of these roles cannot come in
      licensed: license.hasFeature(current, 'roles')
    });
  };

  return {
    getRoles
  };
};
