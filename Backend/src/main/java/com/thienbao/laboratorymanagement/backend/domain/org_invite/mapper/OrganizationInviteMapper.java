package com.thienbao.laboratorymanagement.backend.domain.org_invite.mapper;

import com.thienbao.laboratorymanagement.backend.config.MapStructConfig;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.dto.OrganizationInviteResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.entity.OrganizationInvite;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(config = MapStructConfig.class)
public interface OrganizationInviteMapper {

	@Mapping(target = "organizationId", source = "organization.id")
	@Mapping(target = "organizationName", source = "organization.name")
	@Mapping(target = "organizationCode", source = "organization.code")
	@Mapping(target = "senderUserId", source = "sender.id")
	@Mapping(target = "senderUsername", source = "sender.username")
	@Mapping(target = "senderDisplayName", source = "sender.displayName")
	@Mapping(target = "senderAvatarUrl", source = "sender.avatarUrl")
	@Mapping(target = "senderEmail", source = "sender.email")
	@Mapping(target = "receiverUserId", source = "receiver.id")
	@Mapping(target = "receiverUsername", source = "receiver.username")
	@Mapping(target = "receiverDisplayName", source = "receiver.displayName")
	@Mapping(target = "receiverAvatarUrl", source = "receiver.avatarUrl")
	@Mapping(target = "receiverEmail", source = "receiver.email")
	OrganizationInviteResponseDto toDto(OrganizationInvite invite);

	List<OrganizationInviteResponseDto> toDtoList(List<OrganizationInvite> invites);

}
